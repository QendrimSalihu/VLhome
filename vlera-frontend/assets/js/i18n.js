/*
  VLERA Home — shop languages: Macedonian (default), Albanian, English.

  The shop's pages and scripts are written in Albanian. This file is loaded first, in <head>, and translates
  every Albanian text fragment the moment it enters the page (parser or script, via a MutationObserver that
  runs before the browser paints), so customers never see the Albanian text flash in another language.
  Product and category names are not translated here: they come from the database in each language
  (title / title_mk / title_en …) through window.VleraI18n.lang() used by main.js.

  Dictionary: exact Albanian fragment → [Macedonian, English].
  Patterns: Albanian with {0}, {1} placeholders; captured values are translated too when they are known texts.
  The admin page stays in Albanian (it is for the shop staff).
*/
(function () {
  "use strict";

  var LANGS = ["mk", "sq", "en"];
  var DEFAULT_LANG = "mk";
  var STORAGE_KEY = "vlera_ui_lang";

  function readLang() {
    try {
      var fromUrl = new URLSearchParams(window.location.search).get("lang");
      if (fromUrl && LANGS.indexOf(fromUrl) >= 0) {
        localStorage.setItem(STORAGE_KEY, fromUrl);
        return fromUrl;
      }
      var saved = localStorage.getItem(STORAGE_KEY);
      if (saved && LANGS.indexOf(saved) >= 0) return saved;
    } catch (e) { /* storage blocked: default */ }
    return DEFAULT_LANG;
  }

  var isAdmin = /admin\.html$/i.test(window.location.pathname);
  var LANG = isAdmin ? "sq" : readLang();
  var COL = LANG === "mk" ? 0 : 1;

  // ---------------------------------------------------------------- dictionary: sq → [mk, en]
  var D = {
    // navigation, header, footer
    "Home": ["Почетна", "Home"],
    "Shop": ["Продавница", "Shop"],
    "Ofertat": ["Понуди", "Offers"],
    "Kategorite": ["Категории", "Categories"],
    "About": ["За нас", "About"],
    "Contact": ["Контакт", "Contact"],
    "Kontakt": ["Контакт", "Contact"],
    "Rreth Nesh": ["За нас", "About us"],
    "Porosia Ime": ["Мојата нарачка", "My order"],
    "📦 Porosia Ime": ["📦 Мојата нарачка", "📦 My order"],
    "Statusi i Porosise": ["Статус на нарачка", "Order status"],
    "Kerko produkte...": ["Пребарај производи...", "Search products..."],
    "Kerko produkt...": ["Пребарај производ...", "Search for a product..."],
    "Kerko": ["Пребарај", "Search"],
    "Kerkim": ["Пребарување", "Search"],
    "Shporta": ["Кошничка", "Cart"],
    "Shporta ime": ["Мојата кошничка", "My cart"],
    "Mbyll shportën": ["Затвори ја кошничката", "Close cart"],
    "Hap menune": ["Отвори го менито", "Open menu"],
    "Mbyll menune": ["Затвори го менито", "Close menu"],
    "Mobile navigation": ["Мобилна навигација", "Mobile navigation"],
    "Nis navigimin": ["Започни навигација", "Start navigation"],
    "Navigimi te dyqani": ["Навигација до продавницата", "Directions to the shop"],
    "Tarifat e dërgesës": ["Цени за достава", "Delivery rates"],
    "Wishlist": ["Омилени", "Wishlist"],
    "Luxury Home": ["Luxury Home", "Luxury Home"],
    "Gjuha": ["Јазик", "Language"],
    "Informacione": ["Информации", "Information"],
    "Shiko te gjitha rezultatet": ["Погледни ги сите резултати", "See all results"],
    "Kategori:": ["Категорија:", "Category:"],
    "VLERA Luxury Home – dyqan online për enë kuzhine, sete darke, gota, filxhana dhe dekor shtëpie në Maqedoni. Pagesa në dorëzim, dërgesë e shpejtë në gjithë vendin.": ["VLERA Luxury Home – онлајн продавница за кујнски садови, сетови за ручек, чаши, шолји и декор за домот во Македонија. Плаќање при достава, брза достава низ цела земја.","VLERA Luxury Home – online store for cookware, dinner sets, glasses, cups and home decor in North Macedonia. Cash on delivery and fast nationwide shipping."],
    "VLERA Luxury Home – Enë kuzhine, sete darke dhe dekor shtëpie": ["VLERA Luxury Home – Кујнски садови, сетови за ручек и декор за домот","VLERA Luxury Home – Cookware, dinner sets and home decor"],
    "Shiko të gjitha produktet e VLERA Luxury Home: kuzhinë, tavolinë, dekor, organizim dhe pastrim – me çmime në denarë dhe pagesë në dorëzim.": ["Сите производи на VLERA Luxury Home: кујна, трпеза, декор, организација и чистење – цени во денари и плаќање при достава.","All VLERA Luxury Home products: kitchen, table, decor, storage and cleaning – prices in MKD, cash on delivery."],
    "Ofertat dhe zbritjet aktuale të VLERA Luxury Home – produkte shtëpie me çmime të ulura për kohë të kufizuar.": ["Актуелни понуди и попусти на VLERA Luxury Home – производи за домот по намалени цени за ограничено време.","Current offers and discounts at VLERA Luxury Home – home products at reduced prices for a limited time."],
    "Të gjitha kategoritë e VLERA Luxury Home: enë kuzhine, gota, pjata, dekor, organizim, banjo, kopsht dhe më shumë.": ["Сите категории на VLERA Luxury Home: кујнски садови, чаши, чинии, декор, организација, бања, градина и повеќе.","All VLERA Luxury Home categories: cookware, glasses, plates, decor, storage, bathroom, garden and more."],
    "Njihuni me VLERA Luxury Home – brand për shtëpi me stil, cilësi dhe shërbim premium në Maqedoni.": ["Запознајте ја VLERA Luxury Home – бренд за дом со стил, квалитет и премиум услуга во Македонија.","Meet VLERA Luxury Home – a home brand for style, quality and premium service in North Macedonia."],
    "Kontaktoni VLERA Luxury Home përmes WhatsApp, Instagram ose email – ju përgjigjemi shpejt.": ["Контактирајте ја VLERA Luxury Home преку WhatsApp, Instagram или е-пошта – брзо одговараме.","Contact VLERA Luxury Home via WhatsApp, Instagram or email – we reply quickly."],
    "Llogaria ime": ["Мојата сметка", "My account"],
    "Llogaria ime | VLERA": ["Мојата сметка | VLERA", "My account | VLERA"],
    "Hyr / Regjistrohu": ["Најава / Регистрација", "Sign in / Register"],
    "Llogaria ime në VLERA Luxury Home: porositë tuaja, statusi dhe të dhënat e dërgesës.": ["Мојата сметка во VLERA Luxury Home: вашите нарачки, статусот и податоците за достава.", "My account at VLERA Luxury Home: your orders, their status and delivery details."],
    "Politika e privatësisë": ["Политика за приватност", "Privacy Policy"],
    "Politika e privatësisë | VLERA": ["Политика за приватност | VLERA", "Privacy Policy | VLERA"],
    "Shfaq hartën": ["Прикажи ја мапата", "Show the map"],
    "Harta ngarkohet nga Google Maps": ["Мапата се вчитува од Google Maps", "The map loads from Google Maps"],
    "Slider": ["Слајдер", "Slider"],
    "Kategorite majtas": ["Категории лево", "Categories left"],
    "Kategorite djathtas": ["Категории десно", "Categories right"],

    // trust bar and badges
    "Vetem Cash ne Dorezim": ["Плаќање само во готово при достава", "Cash on delivery only"],
    "Cash on Delivery": ["Плаќање при достава", "Cash on delivery"],
    "Premium Quality": ["Премиум квалитет", "Premium quality"],
    "Konfirmim nga stafi • Kontroll para pageses": ["Потврда од нашиот тим • Проверка пред плаќање", "Confirmed by our team • Check before you pay"],
    "Konfirmim nga stafi": ["Потврда од нашиот тим", "Confirmed by our team"],
    "Kontroll para pageses": ["Проверка пред плаќање", "Check before you pay"],
    "Zgjedhje Premium": ["Премиум избор", "Premium choice"],
    "Oferte e limituar": ["Ограничена понуда", "Limited offer"],
    "Best Seller": ["Најпродавано", "Best seller"],
    "In Stock": ["На залиха", "In stock"],
    "Out of Stock": ["Нема на залиха", "Out of stock"],
    "New": ["Ново", "New"],
    "Top Sold": ["Најпродавани", "Best sellers"],
    "rating": ["оценка", "rating"],
    "Bli Tani": ["Купи сега", "Buy now"],
    "Shto ne Shporte": ["Во кошничка", "Add to cart"],
    "Shto ne shporte": ["Во кошничка", "Add to cart"],
    "Hiqe": ["Отстрани", "Remove"],

    // home
    "Elegance per cdo tryeze": ["Елеганција за секоја трпеза", "Elegance for every table"],
    "Elegance e vertete per shtepine tende": ["Вистинска елеганција за вашиот дом", "True elegance for your home"],
    "Zbulo koleksionin tone premium per kuzhine dhe dekor, me produkte elegante per cdo shtepi moderne.": ["Откријте ја нашата премиум колекција за кујна и декор, со елегантни производи за секој модерен дом.", "Discover our premium kitchen and décor collection, with elegant products for every modern home."],
    "Shiko Produktet": ["Погледни производи", "View products"],
    "Shiko Ofertat": ["Погледни понуди", "View offers"],
    "Shiko Kategorite": ["Погледни категории", "View categories"],
    "Shiko Shop": ["Кон продавницата", "Go to shop"],
    "Kategorite Kryesore": ["Главни категории", "Main categories"],
    "Tarifat e Dergeses": ["Цени за достава", "Delivery rates"],
    "Porosite dergohen me kujdes ne rajon, me cmime te qarta dhe transparente.": ["Нарачките се доставуваат внимателно низ регионот, со јасни и транспарентни цени.", "Orders are delivered carefully across the region, with clear and transparent prices."],
    "Zgjidh zonen per afatin e dergeses.": ["Изберете зона за рокот на достава.", "Choose a zone to see the delivery time."],
    "Maqedoni": ["Македонија", "North Macedonia"],
    "Kosove": ["Косово", "Kosovo"],
    "Shqiperi": ["Албанија", "Albania"],
    "Flamuri i Maqedonise": ["Знаме на Македонија", "Flag of North Macedonia"],
    "Flamuri i Kosoves": ["Знаме на Косово", "Flag of Kosovo"],
    "Flamuri i Shqiperise": ["Знаме на Албанија", "Flag of Albania"],
    "Pse te zgjedhni VLERA": ["Зошто VLERA", "Why VLERA"],
    "Eksperience premium ne cdo porosi, nga cilesia deri te dorezimi.": ["Премиум искуство во секоја нарачка, од квалитетот до доставата.", "A premium experience with every order, from quality to delivery."],
    "Cilesi Premium": ["Премиум квалитет", "Premium quality"],
    "Produkte te perzgjedhura me standard te larte per shtepi elegante.": ["Внимателно избрани производи со висок стандард за елегантни домови.", "Carefully selected products of a high standard for elegant homes."],
    "Dergese e Shpejte": ["Брза достава", "Fast delivery"],
    "Porosia juaj pergatitet me kujdes dhe dergohet ne kohe.": ["Вашата нарачка се подготвува внимателно и се испраќа навреме.", "Your order is prepared carefully and shipped on time."],
    "Pagese ne Dorezim": ["Плаќање при достава", "Payment on delivery"],
    "Cash on Delivery / Payment on Post per blerje me te sigurt.": ["Плаќање во готово при достава, за посигурна купувачка.", "Cash on delivery / payment at the post office for safer shopping."],
    "Sherbim i Besueshem": ["Доверлива услуга", "Reliable service"],
    "Komunikim i qarte dhe mbeshtetje reale per cdo klient.": ["Јасна комуникација и вистинска поддршка за секој клиент.", "Clear communication and real support for every customer."],
    "Produktet": ["Производи", "Products"],
    "Zgjidh produktet tona premium per kuzhine dhe dekor.": ["Изберете од нашите премиум производи за кујна и декор.", "Choose from our premium kitchen and décor products."],
    "Eksploro koleksionet tona te kuruara per nje shtepi me stil.": ["Истражете ги нашите внимателно избрани колекции за дом со стил.", "Explore our curated collections for a stylish home."],
    "Krijo tavolinen tende perfekte sot": ["Создадете ја вашата совршена трпеза денес", "Create your perfect table today"],
    "Koleksione premium, pagese vetem cash ne dorezim dhe poste falas mbi": ["Премиум колекции, плаќање само во готово при достава и бесплатна достава над", "Premium collections, cash on delivery only, and free shipping over"],
    "Porosi te thjeshta me Cash on Delivery / Payment on Post.": ["Едноставни нарачки со плаќање во готово при достава.", "Simple ordering with cash on delivery / payment at the post office."],
    "Porosite tani": ["Нарачајте сега", "Order now"],
    "Sherbim premium nga porosia deri ne dorezim": ["Премиум услуга од нарачката до доставата", "Premium service from order to delivery"],
    "SUPPLY YOUR HOME WITH US!": ["ОПРЕМЕТЕ ГО ВАШИОТ ДОМ СО НАС!", "SUPPLY YOUR HOME WITH US!"],
    "Me shume produkte": ["Повеќе производи", "More products"],

    // shop, categories, offers, search
    "Shfleto produktet": ["Прелистајте ги производите", "Browse products"],
    "Te gjitha produktet": ["Сите производи", "All products"],
    "Zgjidh kategorine": ["Изберете категорија", "Choose a category"],
    "Zgjedh kategorine": ["Изберете категорија", "Choose a category"],
    "Me te rejat": ["Најнови", "Newest"],
    "Cmimi ne rritje": ["Цена: од најниска", "Price: low to high"],
    "Cmimi ne ulje": ["Цена: од највисока", "Price: high to low"],
    "Cmimi min": ["Цена од", "Min price"],
    "Cmimi max": ["Цена до", "Max price"],
    "Me zbritje": ["Со попуст", "On sale"],
    "Vetem New": ["Само нови", "New only"],
    "Vetem Top Sold": ["Само најпродавани", "Best sellers only"],
    "Shpejt": ["Брз избор", "Quick filters"],
    "Pastro": ["Исчисти", "Clear"],
    "Pastro Filtrat": ["Исчисти ги филтрите", "Clear filters"],
    "Kategorite e dyqanit": ["Категории во продавницата", "Shop categories"],
    "Te gjitha kategorite": ["Сите категории", "All categories"],
    "Kliko per produktet e kesaj kategorie": ["Кликнете за производите од оваа категорија", "Click to see the products in this category"],
    "Oferta dhe zbritje": ["Понуди и попусти", "Offers and discounts"],
    "Te gjitha produktet me zbritje aktive.": ["Сите производи со активен попуст.", "All products currently on sale."],
    "Rezultatet e kerkimit": ["Резултати од пребарувањето", "Search results"],
    "Rezultate per": ["Резултати за", "Results for"],
    "Nuk u gjet asgje.": ["Нема резултати.", "Nothing found."],
    "Shkruaj nje fjale per kerkim.": ["Внесете збор за пребарување.", "Type a word to search."],
    "Nuk ka kategori ende.": ["Сè уште нема категории.", "No categories yet."],
    "Nuk ka produkte ende.": ["Сè уште нема производи.", "No products yet."],
    "Pa kategori": ["Без категорија", "No category"],

    // product page
    "Detajet e produktit": ["Детали за производот", "Product details"],
    "Detajet": ["Детали", "Details"],
    "Produkti": ["Производ", "Product"],
    "Produkt": ["Производ", "Product"],
    "Kategori": ["Категорија", "Category"],
    "Produkt premium per kuzhine dhe dekor.": ["Премиум производ за кујна и декор.", "A premium product for kitchen and décor."],
    "Pagesa: Cash on Delivery / Payment on Post": ["Плаќање: во готово при достава", "Payment: cash on delivery / payment at the post office"],
    "Eksperience Premium: Cdo porosi konfirmohet personalisht nga stafi VLERA.": ["Премиум искуство: секоја нарачка лично ја потврдува тимот на VLERA.", "Premium experience: every order is confirmed personally by the VLERA team."],
    "Garanci: Porosia duhet te hapet para postes, ne pranine e korrierit. Nese porosia vjen e demtuar, behet kthimi i pageses ose zevendesimi me produkt te ri.": ["Гаранција: нарачката се отвора пред поштата, во присуство на курирот. Ако нарачката пристигне оштетена, парите се враќаат или производот се заменува со нов.", "Guarantee: open the parcel at the post office, in front of the courier. If it arrives damaged, you get a refund or a new replacement product."],
    "Mund te te pelqejne edhe": ["Можеби ќе ви се допадне и", "You may also like"],
    "Produkti u shtua ne shporte.": ["Производот е додаден во кошничката.", "The product was added to your cart."],
    "Produkti nuk ka stok.": ["Производот нема залиха.", "This product is out of stock."],

    // cart and checkout
    "Shporta e klientit": ["Кошничка на клиентот", "Your cart"],
    "Shporta eshte bosh.": ["Кошничката е празна.", "Your cart is empty."],
    "Shporta është bosh": ["Кошничката е празна", "Your cart is empty"],
    "Zgjidh produktet që të pëlqejnë dhe ato do të shfaqen këtu.": ["Изберете производи што ви се допаѓаат и тие ќе се појават тука.", "Choose the products you like and they will appear here."],
    "Shiko produktet": ["Погледни производи", "View products"],
    "Vazhdo blerjen": ["Продолжи со купување", "Continue shopping"],
    "Vazhdo ne Checkout": ["Продолжи кон плаќање", "Proceed to checkout"],
    "Nentotali": ["Меѓузбир", "Subtotal"],
    "Dergesa": ["Достава", "Delivery"],
    "Posta": ["Пошта", "Shipping"],
    "Totali": ["Вкупно", "Total"],
    "Permbledhja": ["Преглед", "Summary"],
    "Permbledhje": ["Преглед", "Summary"],
    "Ruajtur per me vone": ["Зачувано за подоцна", "Saved for later"],
    "Checkout": ["Нарачка", "Checkout"],
    "Te dhenat e porosise": ["Податоци за нарачката", "Order details"],
    "Emri dhe Mbiemri": ["Име и презиме", "Full name"],
    "Numri i telefonit": ["Телефонски број", "Phone number"],
    "Qyteti": ["Град", "City"],
    "Adresa": ["Адреса", "Address"],
    "Instagram/Facebook (opsionale)": ["Instagram/Facebook (по избор)", "Instagram/Facebook (optional)"],
    "Shenim shtese": ["Дополнителна забелешка", "Additional note"],
    "Zgjedh shtetin / zonen": ["Изберете држава / зона", "Choose country / zone"],
    "Konfirmo porosine": ["Потврди ја нарачката", "Confirm order"],
    "Metoda e pageses: Cash on Delivery / Payment on Post": ["Начин на плаќање: во готово при достава", "Payment method: cash on delivery / payment at the post office"],
    "Zgjidh zonen per afatin e dergeses": ["Изберете зона за рокот на достава", "Choose a zone to see the delivery time"],
    "Ploteso fushat kryesore.": ["Пополнете ги задолжителните полиња.", "Please fill in the required fields."],
    "Porosia u ruajt me sukses.": ["Нарачката е успешно зачувана.", "Your order was saved successfully."],
    "Shkruaj emrin dhe mbiemrin.": ["Внесете име и презиме.", "Enter your full name."],
    "Shkruaj numrin e telefonit.": ["Внесете телефонски број.", "Enter your phone number."],
    "Numri i telefonit duhet te kete 6 deri ne 15 karaktere.": ["Телефонскиот број треба да има од 6 до 15 знаци.", "The phone number must have 6 to 15 characters."],
    "Zgjedh shtetin / zonen e dergeses.": ["Изберете држава / зона за достава.", "Choose the delivery country / zone."],
    "Shkruaj qytetin.": ["Внесете град.", "Enter your city."],
    "Qyteti duhet te kete minimumi 4 karaktere.": ["Градот треба да има најмалку 4 знаци.", "The city must have at least 4 characters."],
    "Shkruaj adresen.": ["Внесете адреса.", "Enter your address."],
    "Adresa duhet te kete minimumi 4 karaktere.": ["Адресата треба да има најмалку 4 знаци.", "The address must have at least 4 characters."],
    "Zgjedh te pakten nje produkt per porosi.": ["Изберете барем еден производ за нарачка.", "Select at least one product to order."],
    "Zona e dergeses nuk ekziston.": ["Зоната за достава не постои.", "This delivery zone does not exist."],
    "Shume kerkesa porosie. Provo perseri pas pak.": ["Премногу нарачки за кратко време. Обидете се повторно наскоро.", "Too many order attempts. Please try again shortly."],
    "Shume mesazhe ne kohe te shkurter. Provo perseri pas pak.": ["Премногу пораки за кратко време. Обидете се повторно наскоро.", "Too many messages in a short time. Please try again shortly."],

    // order success and tracking
    "Porosia U Pranua": ["Нарачката е примена", "Order received"],
    "Porosia u pranua": ["Нарачката е примена", "Order received"],
    "Faleminderit! Porosia juaj u regjistrua me sukses. Do t'ju kontaktojme shpejt.": ["Ви благодариме! Вашата нарачка е успешно регистрирана. Наскоро ќе ве контактираме.", "Thank you! Your order has been placed. We will contact you soon."],
    "Kodi i Porosise Tende": ["Кодот на вашата нарачка", "Your order code"],
    "Kodi i porosise tende": ["Кодот на вашата нарачка", "Your order code"],
    "Kodi i porosise tende sherben per kontrollin e gjendjes se porosise te faqja \"📦 Porosia Ime\".": ["Со кодот на нарачката можете да го проверите нејзиниот статус на страницата „📦 Мојата нарачка“.", "Use your order code to check its status on the \"📦 My order\" page."],
    "Ruaje kete kod. Ky kod perdoret ne faqen \"📦 Porosia Ime\" per te pare gjendjen aktuale te porosise tende.": ["Зачувајте го овој код. Се користи на страницата „📦 Мојата нарачка“ за да го видите тековниот статус на нарачката.", "Keep this code. It is used on the \"📦 My order\" page to see the current status of your order."],
    "Ruajtja e kodit rekomandohet per kontroll me te shpejte te porosise, por nuk eshte e detyrueshme.": ["Препорачуваме да го зачувате кодот за побрза проверка, но не е задолжително.", "Keeping the code is recommended for a quicker check, but it is not required."],
    "Kopjo Kodin": ["Копирај го кодот", "Copy code"],
    "Kodi u kopjua.": ["Кодот е копиран.", "Code copied."],
    "Kopjimi deshtoi.": ["Копирањето не успеа.", "Copying failed."],
    "Kodi:": ["Код:", "Code:"],
    "Kodi": ["Код", "Code"],
    "Data": ["Датум", "Date"],
    "Zona": ["Зона", "Zone"],
    "Statusi": ["Статус", "Status"],
    "Sasia": ["Количина", "Quantity"],
    "Nuk ka porosi": ["Нема нарачки", "No orders"],
    "Nuk u gjet porosia per keto te dhena.": ["Не е пронајдена нарачка за овие податоци.", "No order was found for these details."],
    "Shkruaj kodin e porosise per te pare statusin.": ["Внесете го кодот на нарачката за да го видите статусот.", "Enter your order code to see its status."],
    "Shkruaj kodin e gjurmimit per te pare statusin e porosise.": ["Внесете го кодот за следење за да го видите статусот на нарачката.", "Enter your tracking code to see the order status."],
    "Shiko Statusin": ["Прикажи статус", "Show status"],
    "Shkruaj kodin e porosise.": ["Внесете го кодот на нарачката.", "Enter your order code."],
    "Shkruaj kodin e porosise ne format te sakte.": ["Внесете го кодот на нарачката во точен формат.", "Enter the order code in the correct format."],
    "Kontrollo kodin e porosise.": ["Проверете го кодот на нарачката.", "Check your order code."],
    "Porosia nuk u gjet.": ["Нарачката не е пронајдена.", "Order not found."],
    "Porosia e Pranuar": ["Нарачката е примена", "Order received"],
    "Ne Transport": ["Во транспорт", "In transit"],
    "E Dorezuar": ["Доставена", "Delivered"],
    "E Anuluar": ["Откажана", "Cancelled"],
    "Porosia juaj eshte pranuar nga stafi yne dhe aktualisht eshte ne transport.": ["Вашата нарачка е примена од нашиот тим и моментално е во транспорт.", "Your order has been accepted by our team and is currently in transit."],
    "Stafi yne e ka derguar porosine ne transport. Ju lutem pritni dorezimin.": ["Нашиот тим ја испрати нарачката. Ве молиме почекајте ја доставата.", "Our team has shipped your order. Please wait for delivery."],
    "Porosia juaj eshte dorezuar me sukses. Faleminderit per besimin.": ["Вашата нарачка е успешно доставена. Ви благодариме за довербата.", "Your order has been delivered. Thank you for your trust."],
    "Kjo porosi eshte anuluar. Na kontaktoni nese deshironi ta riaktivizoni.": ["Оваа нарачка е откажана. Контактирајте нè ако сакате повторно да ја активирате.", "This order has been cancelled. Contact us if you would like to reactivate it."],

    // wishlist
    "Nuk ka produkte ne wishlist.": ["Нема производи во омилени.", "There are no products in your wishlist."],

    // about
    "Rreth VLERA Luxury Home": ["За VLERA Luxury Home", "About VLERA Luxury Home"],
    "Nje emer i ndertuar mbi stil, cilesi dhe perkushtim.": ["Име изградено врз стил, квалитет и посветеност.", "A name built on style, quality and dedication."],
    "VLERA Luxury Home eshte nje brand i krijuar per njerez qe e shohin shtepine si reflektim te stilit dhe personalitetit te tyre. Ne sjellim koleksione premium per kuzhine dhe dekor, me linja te pastra, detaje te rafinuara dhe cilesi qe ndihet ne perdorim te perditshem.": ["VLERA Luxury Home е бренд за луѓе што го гледаат домот како одраз на својот стил и карактер. Носиме премиум колекции за кујна и декор, со чисти линии, внимателни детали и квалитет што се чувствува секој ден.", "VLERA Luxury Home is a brand for people who see their home as a reflection of their style and personality. We bring premium kitchen and décor collections with clean lines, careful details and quality you feel every day."],
    "Per ne, luks nuk do te thote tepric, por standard i larte ne cilesi, dizajn dhe sherbim.": ["За нас, луксуз не значи претерување, туку висок стандард во квалитет, дизајн и услуга.", "For us, luxury does not mean excess, but a high standard of quality, design and service."],
    "Misioni yne": ["Нашата мисија", "Our mission"],
    "Misioni i VLERA Luxury Home eshte te ofroje produkte qe ngrisin standardin e jeteses ne shtepi, me fokus ne qendrueshmeri, funksionalitet dhe dizajn elegant.": ["Мисијата на VLERA Luxury Home е да нуди производи што го подигаат квалитетот на живеење дома, со фокус на трајност, функционалност и елегантен дизајн.", "The mission of VLERA Luxury Home is to offer products that raise the standard of living at home, with a focus on durability, functionality and elegant design."],
    "Ne kemi ndertuar nje eksperience blerjeje te thjeshte dhe te sigurt, me pagese ne dorezim dhe komunikim te qarte me klientin.": ["Изградивме едноставно и сигурно купување, со плаќање при достава и јасна комуникација со клиентите.", "We have built a simple and safe shopping experience, with payment on delivery and clear communication with our customers."],

    // contact
    "Jemi këtu për t’ju ndihmuar": ["Тука сме да ви помогнеме", "We are here to help"],
    "Keni pyetje për produktet, porosinë apo dërgesën? Për një përgjigje sa më të shpejtë, na shkruani në Instagram. Ekipi ynë do t’ju ndihmojë me informacionin që ju nevojitet.": ["Имате прашања за производите, нарачката или доставата? За најбрз одговор, пишете ни на Instagram. Нашиот тим ќе ви помогне со информациите што ви се потребни.", "Questions about our products, your order or delivery? For the fastest reply, write to us on Instagram. Our team will help you with the information you need."],
    "Na shkruani në Instagram": ["Пишете ни на Instagram", "Message us on Instagram"],
    "Na ndiqni & Kontaktoni": ["Следете нè и контактирајте нè", "Follow & contact us"],
    "Na gjeni ne harte": ["Најдете нè на мапата", "Find us on the map"],
    "@vlerahomee per produkte te reja, oferta dhe inspirim ditor.": ["@vlerahomee за нови производи, понуди и секојдневна инспирација.", "@vlerahomee for new products, offers and daily inspiration."],
    "Social": ["Социјални мрежи", "Social"],
    "Info": ["Инфо", "Info"],
    "Vlera Home Location": ["Локација на Vlera Home", "Vlera Home location"],
    "Vlera Home, Kemal Sejfula Street nr:27, Skopje 1000, North Macedonia": ["Vlera Home, ул. Кемал Сејфула бр. 27, Скопје 1000, Северна Македонија", "Vlera Home, Kemal Sejfula Street no. 27, Skopje 1000, North Macedonia"],
    "📍 Skopje": ["📍 Скопје", "📍 Skopje"],
    "Mesazhi eshte derguar me sukses!": ["Пораката е успешно испратена!", "Your message was sent!"],
    "Faleminderit! Do t'ju kontaktojme sa me shpejt.": ["Ви благодариме! Ќе ве контактираме што побрзо.", "Thank you! We will contact you as soon as possible."],
    "Ploteso emrin dhe mesazhin.": ["Внесете име и порака.", "Enter your name and message."],
    "Telefoni duhet te kete vetem numra (6-15).": ["Телефонот треба да содржи само бројки (6–15).", "The phone number may contain digits only (6–15)."],
    "Mesazhi nuk u dergua.": ["Пораката не е испратена.", "The message could not be sent."],

    // 404
    "Faqja nuk u gjet.": ["Страницата не е пронајдена.", "Page not found."],
    "Kthehu ne Home": ["Назад на почетна", "Back to home"]
  };

  // Albanian with {n} placeholders → [mk, en]. Tried in order when there is no exact match.
  var P = [
    ["{0} | VLERA", "{0} | VLERA", "{0} | VLERA"],
    ["Poste falas mbi {0}", "Бесплатна достава над {0}", "Free shipping over {0}"],
    ["Posta falas per porosi mbi {0}.", "Бесплатна достава за нарачки над {0}.", "Free shipping on orders over {0}."],
    ["Posta falas per porosi mbi {0}", "Бесплатна достава за нарачки над {0}", "Free shipping on orders over {0}"],
    ["Edhe {0} per poste falas.", "Уште {0} до бесплатна достава.", "{0} more for free shipping."],
    ["Dergesa per {0}: {1} dite.", "Достава за {0}: {1} дена.", "Delivery to {0}: {1} days."],
    ["Dergesa: {0} dite", "Достава: {0} дена", "Delivery: {0} days"],
    ["Sasia: x{0}", "Количина: x{0}", "Quantity: x{0}"],
    ["Stoku: {0} cope", "Залиха: {0} парчиња", "Stock: {0} pcs"],
    ["Set per {0} persona", "Сет за {0} лица", "Set for {0} people"],
    ["Seti eshte per {0} persona.", "Сетот е за {0} лица.", "The set is for {0} people."],
    ["{0} produkte", "{0} производи", "{0} products"],
    ["{0} produkt", "{0} производ", "{0} product"],
    ["Me shume produkte ({0})", "Повеќе производи ({0})", "More products ({0})"],
    ["Nuk mund te shtosh me shume se stoku ({0} cope).", "Не може да додадете повеќе од залихата ({0} парчиња).", "You can't add more than the available stock ({0} pcs)."],
    ["Maksimumi ne stok: {0} cope.", "Најмногу на залиха: {0} парчиња.", "Maximum in stock: {0} pcs."],
    ["Rezultate per: {0}", "Резултати за: {0}", "Results for: {0}"],
    ["Nën {0}", "Под {0}", "Under {0}"],
    ["Produkti {0} nuk ka stok te mjaftueshem.", "Производот {0} нема доволна залиха.", "There is not enough stock of {0}."],
    ["Produkti {0} nuk eshte aktiv.", "Производот {0} не е активен.", "{0} is no longer available."],
    ["Produkti {0} nuk ekziston.", "Производот {0} не постои.", "Product {0} does not exist."],
    ["{0} den.", "{0} ден.", "{0} MKD."],
    ["{0} den", "{0} ден", "{0} MKD"],
    ["{0} denar", "{0} ден", "{0} MKD"],
    ["{0} ({1})", "{0} ({1})", "{0} ({1})"]
  ];

  // ---------------------------------------------------------------- engine
  var dict = Object.create(null);
  Object.keys(D).forEach(function (k) { dict[norm(k)] = D[k][COL]; });

  var patterns = P.map(function (p) {
    var src = p[0].replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/\{(\d)\}/g, "(.+?)");
    var order = (p[0].match(/\{\d\}/g) || []).map(function (x) { return Number(x[1]); });
    return { re: new RegExp("^" + src + "$"), order: order, out: p[COL + 1], generic: /^\{0\} \(\{1\}\)$/.test(p[0]) };
  });

  function norm(s) { return String(s).replace(/\s+/g, " ").trim(); }

  // Exact text, then patterns; undefined when the text is not known.
  function translate(text, depth) {
    var key = norm(text);
    if (!key) return undefined;
    if (dict[key] !== undefined) return dict[key];
    if ((depth || 0) > 2) return undefined;
    for (var i = 0; i < patterns.length; i++) {
      var p = patterns[i];
      var m = key.match(p.re);
      if (!m) continue;
      var vals = [];
      var known = false;
      p.order.forEach(function (n, idx) {
        var v = m[idx + 1];
        var tv = translate(v, (depth || 0) + 1);
        if (tv !== undefined) known = true;
        vals[n] = tv !== undefined ? tv : v;
      });
      if (p.generic && !known) continue; // "{0} ({1})" only for known texts, e.g. "Kosove (338 den)"
      return p.out.replace(/\{(\d)\}/g, function (_, n) { return vals[Number(n)]; });
    }
    return undefined;
  }

  var ATTRS = ["placeholder", "title", "aria-label", "alt"];
  var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, CODE: 1 };

  function translateTextNode(node) {
    var parent = node.parentNode;
    if (!parent || SKIP[parent.nodeName] || (parent.closest && parent.closest("[data-no-i18n]"))) return;
    var value = node.nodeValue;
    if (!/\p{L}{2}/u.test(value)) return;
    var out = translate(value);
    if (out === undefined || out === norm(value)) return;
    var lead = value.match(/^\s*/)[0];
    var trail = value.match(/\s*$/)[0];
    node.nodeValue = lead + out + trail;
  }

  function translateElementAttrs(el) {
    if (el.closest && el.closest("[data-no-i18n]")) return;
    if (el.tagName === "META") {
      var key = el.getAttribute("name") || el.getAttribute("property") || "";
      if (/^(description|og:title|og:description)$/.test(key)) {
        var c = el.getAttribute("content");
        var tc = translate(c);
        if (tc !== undefined && tc !== c) el.setAttribute("content", tc);
      }
      return;
    }
    for (var i = 0; i < ATTRS.length; i++) {
      var a = ATTRS[i];
      if (!el.hasAttribute(a)) continue;
      var v = el.getAttribute(a);
      var out = translate(v);
      if (out !== undefined && out !== v) el.setAttribute(a, out);
    }
    if (el.tagName === "INPUT" && /^(submit|button)$/i.test(el.type)) {
      var o = translate(el.value);
      if (o !== undefined && o !== el.value) el.value = o;
    }
  }

  function translateTree(root) {
    if (!root) return;
    if (root.nodeType === 3) { translateTextNode(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1) {
      if (SKIP[root.nodeName] && root.nodeName !== "TEXTAREA") return;
      translateElementAttrs(root);
    }
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    var n;
    while ((n = walker.nextNode())) {
      if (n.nodeType === 3) translateTextNode(n);
      else translateElementAttrs(n);
    }
  }

  // ---------------------------------------------------------------- switcher
  var LABELS = { mk: "МК", sq: "SQ", en: "EN" };
  var NAMES = { mk: "Македонски", sq: "Shqip", en: "English" };
  var FLAGS = { mk: "/assets/flags/lang-mk.svg", sq: "/assets/flags/lang-sq.svg", en: "/assets/flags/lang-en.svg" };
  var LANG_WORD = { mk: "Јазик", sq: "Gjuha", en: "Language" };

  function setLang(lang) {
    if (LANGS.indexOf(lang) < 0 || lang === LANG) return;
    try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* ignore */ }
    var url = new URL(window.location.href);
    url.searchParams.delete("lang");
    window.location.replace(url.toString());
  }

  function flagImg(l) {
    var img = document.createElement("img");
    img.className = "lang-flag";
    img.src = FLAGS[l];
    img.alt = "";
    img.width = 20;
    img.height = 15;
    img.decoding = "async";
    img.setAttribute("aria-hidden", "true");
    return img;
  }

  // All three languages side by side (desktop header, mobile menu).
  function buildSwitcher(extraClass) {
    var wrap = document.createElement("div");
    wrap.className = "lang-switcher" + (extraClass ? " " + extraClass : "");
    wrap.setAttribute("role", "group");
    wrap.setAttribute("data-no-i18n", "");
    wrap.setAttribute("aria-label", LANG_WORD[LANG]);
    LANGS.forEach(function (l) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "lang-switcher__btn" + (l === LANG ? " is-active" : "");
      b.appendChild(flagImg(l));
      var code = document.createElement("span");
      code.textContent = LABELS[l];
      b.appendChild(code);
      b.title = NAMES[l];
      b.setAttribute("lang", l);
      b.setAttribute("aria-label", NAMES[l]);
      b.setAttribute("aria-pressed", l === LANG ? "true" : "false");
      b.addEventListener("click", function () { setLang(l); });
      wrap.appendChild(b);
    });
    return wrap;
  }

  // Compact flag button with a list (phone header, where space is short).
  function buildPicker() {
    var wrap = document.createElement("div");
    wrap.className = "lang-pick";
    wrap.setAttribute("data-no-i18n", "");
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "lang-pick__btn";
    btn.setAttribute("aria-haspopup", "true");
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-label", LANG_WORD[LANG] + ": " + NAMES[LANG]);
    btn.appendChild(flagImg(LANG));
    var code = document.createElement("span");
    code.className = "lang-pick__code";
    code.textContent = LABELS[LANG];
    btn.appendChild(code);
    var caret = document.createElement("span");
    caret.className = "lang-pick__caret";
    caret.setAttribute("aria-hidden", "true");
    btn.appendChild(caret);
    var menu = document.createElement("div");
    menu.className = "lang-pick__menu";
    menu.setAttribute("role", "menu");
    menu.hidden = true;
    LANGS.forEach(function (l) {
      var item = document.createElement("button");
      item.type = "button";
      item.className = "lang-pick__item" + (l === LANG ? " is-active" : "");
      item.setAttribute("role", "menuitemradio");
      item.setAttribute("aria-checked", l === LANG ? "true" : "false");
      item.setAttribute("lang", l);
      item.appendChild(flagImg(l));
      var name = document.createElement("span");
      name.textContent = NAMES[l];
      item.appendChild(name);
      item.addEventListener("click", function () {
        if (l === LANG) close(); else setLang(l);
      });
      menu.appendChild(item);
    });
    function open() {
      menu.hidden = false;
      btn.setAttribute("aria-expanded", "true");
      var active = menu.querySelector(".is-active");
      if (active) active.focus();
      document.addEventListener("click", outside, true);
      document.addEventListener("keydown", onKey);
    }
    function close() {
      menu.hidden = true;
      btn.setAttribute("aria-expanded", "false");
      document.removeEventListener("click", outside, true);
      document.removeEventListener("keydown", onKey);
    }
    function outside(e) { if (!wrap.contains(e.target)) close(); }
    function onKey(e) {
      if (e.key === "Escape") { close(); btn.focus(); return; }
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      var items = Array.prototype.slice.call(menu.querySelectorAll(".lang-pick__item"));
      var i = items.indexOf(document.activeElement);
      var next = items[(i + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length];
      if (next) { e.preventDefault(); next.focus(); }
    }
    btn.addEventListener("click", function () { if (menu.hidden) open(); else close(); });
    wrap.appendChild(btn);
    wrap.appendChild(menu);
    return wrap;
  }

  function mountSwitchers() {
    if (isAdmin) return;
    var actions = document.querySelector(".header .header-actions");
    if (!actions) return;
    if (!actions.querySelector(".lang-switcher")) actions.appendChild(buildSwitcher("lang-switcher--header"));
    if (!actions.querySelector(".lang-pick")) actions.appendChild(buildPicker());
  }

  // ---------------------------------------------------------------- boot
  window.VleraI18n = {
    lang: function () { return LANG; },
    langs: LANGS.slice(),
    translate: function (s) { var t = translate(s); return t === undefined ? s : t; },
    setLang: setLang,
    mountMobile: function (container) {
      if (isAdmin || !container || container.querySelector(".lang-switcher")) return;
      var sw = buildSwitcher("lang-switcher--mobile");
      var close = container.querySelector(".mobile-nav-close");
      if (close) container.insertBefore(sw, close); else container.appendChild(sw);
    }
  };

  document.documentElement.lang = LANG;
  document.documentElement.setAttribute("data-lang", LANG);
  if (isAdmin || LANG === "sq") {
    document.addEventListener("DOMContentLoaded", mountSwitchers);
    return;
  }

  // Alerts and confirms shown by the shop scripts.
  var nativeAlert = window.alert.bind(window);
  window.alert = function (msg) { var t = translate(msg); return nativeAlert(t === undefined ? msg : t); };
  var nativeConfirm = window.confirm.bind(window);
  window.confirm = function (msg) { var t = translate(msg); return nativeConfirm(t === undefined ? msg : t); };

  var observer = new MutationObserver(function (records) {
    for (var i = 0; i < records.length; i++) {
      var r = records[i];
      if (r.type === "characterData") translateTextNode(r.target);
      else if (r.type === "attributes") translateElementAttrs(r.target);
      else for (var j = 0; j < r.addedNodes.length; j++) translateTree(r.addedNodes[j]);
    }
  });
  observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS.concat(["value"]) });
  translateTree(document.documentElement);
  document.addEventListener("DOMContentLoaded", function () {
    translateTree(document.documentElement);
    mountSwitchers();
  });
})();
