import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sqlite3 from "sqlite3";
import { open } from "sqlite";
import { AsyncLocalStorage } from "node:async_hooks";
import { env } from "../config/env.js";

/*
  One SQLite connection is shared by every request. A transaction (BEGIN ... COMMIT/ROLLBACK) on it must
  be exclusive: otherwise a second request's BEGIN fails, or its writes land inside - and get rolled back
  with - somebody else's transaction (two orders at the same moment). guardTransactions makes that
  impossible without changing any caller: BEGIN waits for the running transaction to finish, and while a
  transaction is open every statement from other requests waits (transactions last milliseconds).
  The owner is recognised through AsyncLocalStorage: BEGIN marks the calling request's async context.
*/
const txContext = new AsyncLocalStorage();
const TX_START = /^\s*BEGIN\b/i;
const TX_END = /^\s*(COMMIT|END|ROLLBACK)\b(?!\s+TO)/i;

function guardTransactions(db) {
  let owner = null; // marker object of the request holding the transaction
  let openTx = Promise.resolve(); // resolves when the current transaction ends
  let endTx = () => {};
  let queueTail = Promise.resolve(); // strict first-come order for transactions
  const ownsTx = () => owner !== null && txContext.getStore() === owner;

  async function waitTurn() {
    while (owner !== null && !ownsTx()) await openTx;
  }

  const wrap = (name) => {
    const original = db[name].bind(db);
    db[name] = (sql, ...args) => {
      const text = typeof sql === "string" ? sql : "";
      if (name === "exec" && TX_START.test(text) && !ownsTx()) {
        const marker = {};
        txContext.enterWith(marker); // the caller's following awaits now carry the marker
        let release;
        const myTurn = queueTail;
        queueTail = new Promise((resolve) => { release = resolve; });
        return (async () => {
          await myTurn; // the previous transaction has ended
          owner = marker; // set in the same tick the turn arrives: no other transaction can slip in
          openTx = new Promise((resolve) => { endTx = () => { resolve(); release(); }; });
          try {
            return await original(sql, ...args);
          } catch (error) {
            owner = null;
            endTx();
            throw error;
          }
        })();
      }
      if (name === "exec" && TX_END.test(text) && ownsTx()) {
        return original(sql, ...args).finally(() => {
          owner = null;
          endTx();
        });
      }
      if (ownsTx() || owner === null) return original(sql, ...args);
      return waitTurn().then(() => original(sql, ...args));
    };
  };
  for (const name of ["exec", "run", "get", "all", "each", "prepare"]) if (typeof db[name] === "function") wrap(name);
  return db;
}

let dbPromise;
const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
let resolvedDbPathCache = "";

export function resolveAppPath(inputPath) {
  return path.isAbsolute(inputPath) ? inputPath : path.resolve(backendRoot, inputPath);
}

export function getResolvedDbPath() {
  if (!resolvedDbPathCache) {
    resolvedDbPathCache = resolveAppPath(env.dbPath);
  }
  return resolvedDbPathCache;
}

export function getDb() {
  if (!dbPromise) {
    const requestedResolvedPath = getResolvedDbPath();
    const openAtPath = async (filePath) =>
      open({
        filename: filePath,
        driver: sqlite3.Database
      });

    dbPromise = (async () => {
      const requestedDir = path.dirname(requestedResolvedPath);
      const normalizedPath = requestedResolvedPath.replace(/\\/g, "/");

      if (env.isProduction) {
        if (!normalizedPath.startsWith("/var/data/")) {
          throw new Error(`Unsafe production DB path: ${requestedResolvedPath}. Must be under /var/data/.`);
        }
      } else {
        fs.mkdirSync(requestedDir, { recursive: true });
      }

      try {
        return guardTransactions(await openAtPath(requestedResolvedPath));
      } catch (error) {
        if (env.isProduction) {
          throw new Error(`Production DB open failed at ${requestedResolvedPath}: ${error?.message || error}`);
        }
        throw error;
      }
    })();
  }
  return dbPromise;
}
