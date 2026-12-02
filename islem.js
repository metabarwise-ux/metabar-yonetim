/* Metabar Wise Yönetim — İşlemler (tek tık etiket işlemi).
   Sitedeki yönetici panelinden ?islem=onay&prog=ugc&ids=123,456 gibi bir bağlantıyla açılır (ya da menüden elle doldurulur).
   Etiket kuralları sitedeki İşlem sihirbazıyla (mw-yonetim-ortak.js) ve UGC iş aracıyla (mw-yonetim-ugc.js) birebir aynıdır.
   Hiçbir şey otomatik yazılmaz: önizleme + ön kontroller, ardından kullanıcı "Uygula"ya basınca tagsRemove/tagsAdd çalışır.
   app.js içindeki /islem rotası window.MWEK.ciz("islem", kap, gql) çağırır; bu dosya o çağrıyı karşılar. */
(function () {
  "use strict";

  /* ---- Derin bağlantı: admin URL'sindeki sorgu parametrelerini uygulamanın #/islem rotasına taşı ---- */
  var ANAHTAR = ["islem", "is", "prog", "id", "ids", "kurum", "krol", "paket", "durum", "tarih", "kod", "ucret", "ay", "firma", "takip", "siparis", "no", "tur", "adet", "tutar", "kalem", "donem", "belge", "platform", "bitis", "url", "kaynak", "donus"];
  var BEKLEYEN = "mwy-islem-bekleyen";
  (function derinBag() {
    try {
      var sp = new URLSearchParams(location.search), h = "";
      if (sp.get("islem") || sp.get("is") || sp.get("mwislem")) {
        var q = new URLSearchParams();
        ANAHTAR.forEach(function (k) { var v = sp.get(k) || sp.get("mw" + k); if (v) q.set(k === "is" ? "islem" : k, v); });
        if (q.get("islem") === "ugc") q.set("islem", "ugcis");
        if (q.get("islem") === "ret") q.set("islem", "red");
        if (sp.get("mwislem")) q.set("islem", sp.get("mwislem"));
        h = "#/islem?" + q.toString();
        // Bu bağlantı ekranda gösterildiyse (aynı oturumda) tekrar yönlendirme yok; kullanıcı başka sayfaya geçebilsin.
        if (sessionStorage.getItem("mwy-islem-derin:" + h)) return;
        // Yetkilendirme / yeniden yükleme araya girerse kaybolmasın: gösterilene kadar sakla.
        sessionStorage.setItem(BEKLEYEN, JSON.stringify({ h: h, t: Date.now() }));
      } else {
        var b = JSON.parse(sessionStorage.getItem(BEKLEYEN) || "null");
        if (!b || !b.h || Date.now() - b.t > 15 * 60 * 1000) { sessionStorage.removeItem(BEKLEYEN); return; }
        h = b.h;
      }
      var git = function () { if (location.hash.indexOf("#/islem") !== 0 || location.hash !== h) location.hash = h; };
      git();
      // Uygulama ilk açılışta kendi rotasını yazarsa (ör. #/), kısa süre içinde bağlantıya geri dön.
      var n = 0, tk = setInterval(function () { if (!sessionStorage.getItem(BEKLEYEN) || ++n > 40) return clearInterval(tk); if (location.hash.indexOf("#/islem") !== 0) git(); }, 150);
    } catch (e) {}
  })();
  function derinTuket() {
    try {
      var b = JSON.parse(sessionStorage.getItem(BEKLEYEN) || "null");
      if (b && b.h && location.hash === b.h) { sessionStorage.setItem("mwy-islem-derin:" + b.h, "1"); sessionStorage.removeItem(BEKLEYEN); }
    } catch (e) {}
  }

  var H = { diyetisyen: "diyetisyen", hekim: "hekim", influencer: "influencer", kurum: "klinik", ugc: "ugc" };
  var ISLEMLER = [
    ["onay", "Başvuruyu onayla"], ["kuyruk", "E-postayla gelen başvuruyu kuyruğa al"], ["red", "Başvuruyu reddet"],
    ["paket", "Deneme paketi durumunu güncelle"], ["kodac", "Influencer kodunu aç"], ["ekip", "Kuruma kişi ekle"],
    ["cikar", "Ortaklığı sonlandır"], ["ugcis", "UGC iş durumunu güncelle"], ["kargo", "Paket kargo takip / sipariş no"], ["materyal", "Materyal talebi durumu"],
    ["odeme", "Hakediş / UGC ödemesini kaydet"], ["siparis", "0 TL gönderim siparişi taslağı"], ["icerik", "İçerik onay durumu"], ["ugchak", "UGC kullanım hakkı bitişi"], ["belge", "Hakediş belgesi durumu"], ["kisi", "Kişi genel görünümü"]
  ];
  var PROG = [["diyetisyen", "Diyetisyen"], ["influencer", "Influencer"], ["hekim", "Hekim / Kurum — hekim"], ["kurum", "Hekim / Kurum — kurum"], ["ugc", "UGC içerik üreticisi"]];
  var PAKET_DURUM = [["onay", "Onaylandı · kargolanacak"], ["kargo", "Kargoya verildi"], ["teslim", "Teslim edildi · içerik bekleniyor"], ["tamam", "İçerik onaylandı · tamamlandı"], ["gecikti", "Paylaşım süresi doldu"], ["ihlal", "Sözleşme ihlali"]];
  var UGC_DURUM = [["talep", "Talep"], ["onay", "Onay"], ["kargo", "Kargo"], ["uretim", "Üretim"], ["teslim", "Teslim"], ["revizyon", "Revizyon"], ["onaylandi", "Onaylandı"], ["odendi", "Ödendi"], ["iptal", "İptal"]];
  var MAT_DURUM = [["yeni", "Yeni talep"], ["hazir", "Hazırlandı"], ["kargo", "Kargoya verildi"], ["teslim", "Teslim edildi"]];
  var FIRMA = [["yurtici", "Yurtiçi Kargo"], ["aras", "Aras Kargo"], ["mng", "MNG / DHL eCommerce"], ["surat", "Sürat Kargo"], ["ptt", "PTT Kargo"], ["hepsijet", "HepsiJET"], ["kolaygelsin", "Kolay Gelsin"], ["diger", "Diğer"]];
  var IC_DURUM = [["onay", "Onaylandı"], ["revize", "Düzeltme istendi"], ["red", "Uygun değil"]];
  var BELGE_DURUM = [["bekleniyor", "Bekleniyor"], ["geldi", "Geldi"], ["eksik", "Eksik / hatalı"]];
  function urlTemiz(u) { u = String(u || "").trim().replace(/[,\s]/g, ""); return /^https?:\/\/[^\s]+$/i.test(u) ? u.slice(0, 230) : ""; }
  var PLATFORM = [["instagram", "Instagram"], ["tiktok", "TikTok"], ["youtube", "YouTube"], ["diger", "Diğer"]];
  var PAKET_AD = { PS1: "Protein Şase", PC1: "Proteinli Çorba", VT1: "Vitamin Tablet", KL1: "Kolajen" };
  var KROL = [["hekim", "Hekim"], ["diyetisyen", "Diyetisyen"], ["yonetici", "Kurum yöneticisi"]];
  var GECMIS = "mwy-islem-gecmis";
  var SITE = "https://www.metabarwise.com";

  function esc(a) { return String(a == null ? "" : a).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function bugun() { var a = new Date(); a.setMinutes(a.getMinutes() - a.getTimezoneOffset()); return a.toISOString().slice(0, 10); }
  function kodla(a) { return String(a || "").toUpperCase().replace(/[^A-Z0-9ÇĞİÖŞÜ_-]/g, "").replace(/Ç/g, "C").replace(/Ğ/g, "G").replace(/İ/g, "I").replace(/Ö/g, "O").replace(/Ş/g, "S").replace(/Ü/g, "U"); }
  function ayEkle(t, ay) { var d = new Date(t + "T12:00:00"); if (isNaN(d)) d = new Date(); d.setMonth(d.getMonth() + (Number(ay) || 12)); return d.toISOString().slice(0, 10); }
  function ad(liste, k) { var x = liste.filter(function (a) { return a[0] === k; })[0]; return x ? x[1] : k; }
  function toast(m) { try { if (window.shopify && shopify.toast) shopify.toast.show(m); } catch (e) {} }
  function oku(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }
  function yaz(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function gid(id) { id = String(id).trim(); return /^gid:/.test(id) ? id : "gid://shopify/Customer/" + id.replace(/\D/g, ""); }
  function parca(a) { return String(a || "").trim().replace(/[:\s,]+/g, ""); }
  function buAy() { return bugun().slice(0, 7); }
  function yeniNo(on) { return on + Date.now().toString(36).toUpperCase(); }
  function tlSayi(v) { var x = parseFloat(String(v == null ? "" : v).replace(",", ".")); return isNaN(x) ? 0 : Math.round(x * 100) / 100; }
  function kisiAnahtar(k) { return sayi(k.id); }
  function kalemUgc(E) { var k = String(E.kalem || "").toLowerCase(); return k && k !== "hakedis" && k !== "nakit"; }
  function ugcKod(E) { var k = String(E.kalem || "").toLowerCase(); return kodla(k === "ugc" ? E.kod : (kalemUgc(E) ? E.kalem : E.kod)); }
  function sayi(id) { return String(id).split("/").pop(); }

  /* ---- Etiket kuralları: sitedeki sihirbazın pa() fonksiyonu + UGC iş aracı ---- */
  function kurallar(E) {
    var a = [], e = [], i = [], n = "", r = kodla(E.kurum).toLowerCase();
    if ("onay" === E.islem && "ugc" === E.prog) {
      e = ["uzmanbekliyor", "uzmanbasvuru", "basvuru:ugc", "basvururol:ugc"];
      a = ["uzmanonayli", "ortak:ugc"];
      i = ["UGC hesabına <code>uzman</code> etiketi eklenmez; kişi UGC paneline yönlendirilir.", "Onay mesajını “Mesaj şablonları”ndan ya da UGC işleri bölümünden gönderin."];
      n = "Kişi bir sonraki girişinde doğrudan UGC paneline yönlendirilir.";
    } else if ("onay" === E.islem) {
      a = ["danisman-onay"];
      if ("hekim" === E.prog && r) a.push("kurum:" + r, "kurumrol:hekim");
      if ("kurum" === E.prog && r) a.push("kurum:" + r);
      i = ["Gerisini Flow yapar: başvuru etiketlerini temizler, rol etiketlerini ekler, kişisel indirim kodunu oluşturur ve hoş geldin e-postasını gönderir."];
      if ("influencer" === E.prog) i.push("Influencer deneme aşamasında başlar; kodu panelde ilk içerik onayına kadar kilitli görünür.");
      if ("kurum" === E.prog) i.push("Tema düzenleyicide İş ortaklığı paneli bölümüne Kurum bloğu ekleyin ve aynı adla ortak hasta indirim kodunu oluşturun.");
      n = "Kişi bir sonraki girişinde doğrudan kendi paneline yönlendirilir.";
    } else if ("kuyruk" === E.islem) {
      a = ["uzmanbasvuru", "basvuru:" + E.prog, "basvururol:" + H[E.prog]];
      i = ["Birkaç saniye içinde Flow kişiye <code>uzmanbekliyor</code> ekler; ardından başvuruyu onaylayabilirsiniz."];
    } else if ("red" === E.islem) {
      e = ["uzmanbekliyor", "uzmanbasvuru", "basvuru:" + E.prog, "basvururol:" + H[E.prog]];
      a = ["basvurusonuc:red"];
      i = ["Kibar ret mesajını sitedeki başvuru ayrıntısından ya da “Mesaj şablonları”ndan gönderin.", "Kişi normal müşteri olarak alışverişe devam edebilir; hesabı silmeyin."];
      n = "Ret etiketi, aynı kişinin tekrar başvurusunu fark etmenizi sağlar.";
    } else if ("paket" === E.islem) {
      a = ["gonderim:" + (kodla(E.paket) || "PAKET").toLowerCase() + ":" + E.durum + ":" + (E.tarih || bugun())];
      if ("tamam" !== E.durum) a.push("paketdurum:" + E.durum);
      e = ["onay", "kargo", "teslim", "tamam", "gecikti", "ihlal"].filter(function (x) { return x !== E.durum; }).map(function (x) { return "paketdurum:" + x; });
      if ("tamam" === E.durum) e.push("paketdurum:tamam");
      if ("onay" === E.durum) { a.push("sozlesme:seeding-v1"); i = ["Sözleşme onayının talep e-postasında yer aldığını kontrol edin.", "Kargo Yönetimi uygulamasında 0 TL gönderim siparişi oluşturun."]; }
      if ("kargo" === E.durum) i = ["Takip numarasını mesajla iletin."];
      if ("teslim" === E.durum) i = ["Paylaşım süresi teslim tarihinden itibaren işler."];
      if ("tamam" === E.durum) i = ["İçerikte işbirliği ibaresi olduğunu ve tedavi/zayıflatma iddiası olmadığını kontrol ettiniz.", "İlk onaylı içerikse “Influencer kodunu aç” işlemini de uygulayın."];
      if ("gecikti" === E.durum) i = ["Hatırlatma mesajı gönderin; makul bir ek süre tanıyabilirsiniz."];
      if ("ihlal" === E.durum) i = ["Sözleşmedeki ürün bedeli maddesine göre bedel bildirimini yazılı gönderin."];
    } else if ("kodac" === E.islem) {
      e = ["infdurum:deneme"];
      i = ["İndirimler bölümünde kişisel INF… kodunun aktif olduğunu kontrol edin.", "Kişiye “Kodunuz açıldı” mesajını gönderin."];
    } else if ("ekip" === E.islem) {
      a = ["uzmanonayli", "kurum:" + (r || "kurumkodu"), "kurumrol:" + E.krol];
      if ("yonetici" === E.krol) a.push("ortak:kurum");
      i = ["Kişi ilk girişte kurum paneline yönlendirilir; kendi QR ve hasta linki oluşur."];
    } else if ("cikar" === E.islem) {
      e = ["uzman", "uzmanonayli", "ortak:diyetisyen", "ortak:hekim", "ortak:influencer", "ortak:kurum", "infdurum:deneme", "kurumrol:yonetici", "kurumrol:hekim", "kurumrol:diyetisyen"];
      a = ["ortaklik:sonlandi"];
      i = ["İndirimler bölümünde kişinin kodunu devre dışı bırakın (silmeyin).", "Bekleyen kazanç varsa son hakedişi kapatın.", "Varsa kurum:&lt;kod&gt; etiketini de kaldırın."];
    } else if ("ugcis" === E.islem) {
      var kod = kodla(E.kod).replace(/_/g, "");
      var t = E.tarih || bugun();
      a = ["ugc:" + (kod || "KOD") + ":" + E.durum + ":" + t];
      if ("onaylandi" === E.durum) a.push("ugchak:" + (kod || "KOD") + ":" + ayEkle(t, E.ay));
      var uc = parseFloat(E.ucret);
      if (("onaylandi" === E.durum || "odendi" === E.durum) && !isNaN(uc) && uc > 0) a.push("ugcucret:" + (kod || "KOD") + ":" + uc);
      i = ["Panel en yeni tarihli durumu gösterir; eski durum etiketlerini silmek gerekmez."];
    } else if ("kargo" === E.islem) {
      var pk = (kodla(E.paket) || "PAKET").toLowerCase(), o = [];
      if (parca(E.takip)) { a.push("kargotakip:" + pk + ":" + (parca(E.firma).toLowerCase() || "diger") + ":" + parca(E.takip)); o.push("kargotakip:" + pk + ":"); }
      if (parca(E.siparis)) { a.push("gonderimsip:" + pk + ":" + parca(E.siparis).replace(/^#/, "")); o.push("gonderimsip:" + pk + ":"); }
      i = ["Bu işlem yalnızca takip ve sipariş bilgisini ekler; paket durumunu “Deneme paketi durumunu güncelle” ile “Kargoya verildi” yapın.", "Takip numarasını kişiye mesajla da iletin."];
      return { ekle: a, kaldir: e, onek: o, adim: i, not: "Takip no saatlik özetle sitedeki panele yansır." };
    } else if ("materyal" === E.islem) {
      var no = kodla(E.no) || "NO", tur = String(E.tur || "").toLowerCase().split(/[+,\s]+/).map(parca).filter(Boolean).join("+"), adet = parseInt(E.adet, 10);
      a = ["materyal:" + no + ":" + E.durum + ":" + (E.tarih || bugun()) + (tur ? ":" + tur + (adet > 0 ? ":" + adet : "") : "")];
      i = ["Aynı talep numarasının önceki durum etiketi kaldırılır; tür ve adet eski etiketten korunur.", "Kargoya verildiyse takip numarasını kuruma iletin."];
      return { ekle: a, kaldir: e, onek: ["materyal:" + no + ":"], tasi: !tur, adim: i, not: "" };
    } else if ("odeme" === E.islem) {
      if (kalemUgc(E)) {
        var uk = ugcKod(E) || "KOD";
        return { ekle: ["ugc:" + uk + ":odendi:" + (E.tarih || bugun())], kaldir: [], adim: ["Ödemeyi bankadan yaptıktan sonra kaydedin.", "Eski aşama etiketleri silinmez: panel en yeni aşamayı gösterir, onay tarihi kullanım hakkı hesabı için korunur."], not: "",
          kisiBasi: function (k) { var t = tlSayi(E.tutarlar[kisiAnahtar(k)]); return t > 0 ? { ekle: ["ugcucret:" + uk + ":" + t], onek: ["ugcucret:" + uk + ":"] } : {}; } };
      }
      var don = /^\d{4}-\d{2}$/.test(E.donem) ? E.donem : buAy(), bel = String(E.belge || "").replace(/[^A-Za-z0-9\-\/]/g, "").slice(0, 30);
      return { ekle: [], kaldir: [], adim: ["Ödemeyi bankadan yaptıktan sonra kaydedin; tutar ortağın panelinde “Ödenen” olarak görünür (saatlik özetle).", "Belge (e-arşiv fatura / serbest meslek makbuzu) numarasını eklemeniz, aynı ay içindeki iki ödemeyi ayırır."], not: "",
        kisiBasi: function (k) { var t = tlSayi(E.tutarlar[kisiAnahtar(k)]); return t > 0 ? { ekle: ["odeme:" + don + ":" + t.toFixed(2) + (bel ? ":" + bel : "")] } : {}; } };
    } else if ("siparis" === E.islem) {
      return { ekle: [], kaldir: [], yalnizTaslak: true, adim: ["Taslak Shopify'da “Taslak siparişler” altında açılır; ürünleri ve adresi kontrol edip siparişi orada siz oluşturursunuz.", "Sipariş oluşunca numarasını “Paket kargo takip / sipariş no” işlemiyle pakete bağlayın."], not: "" };
    } else if ("icerik" === E.islem) {
      return { ekle: [], kaldir: [], adim: ["Onaylandıysa ve ilk onaylı içerikse “Influencer kodunu aç” işlemini de uygulayın."], not: "",
        kisiBasi: function (k) {
          var no = String(E.icsec[kisiAnahtar(k)] || E.no || "").toLowerCase().replace(/[^a-z0-9]/g, ""); if (!no) return {};
          var eski = (k.tags || []).filter(function (t) { return t.toLowerCase().indexOf("icerik:" + no + ":") === 0; })[0];
          var pl = parca(E.platform).toLowerCase() || (eski ? String(eski.split(":")[3] || "") : "") || "instagram";
          var u = urlTemiz(E.url);
          return u ? { ekle: ["icerik:" + no + ":" + E.durum + ":" + pl, "iceriklink:" + no + ":" + u], onek: ["icerik:" + no + ":", "iceriklink:" + no + ":"] } : { ekle: ["icerik:" + no + ":" + E.durum + ":" + pl], onek: ["icerik:" + no + ":"] };
        } };
    } else if ("belge" === E.islem) {
      var bd = /^\d{4}-\d{2}$/.test(E.donem) ? E.donem : buAy();
      return { ekle: ["belge:" + bd + ":" + E.durum], kaldir: [], onek: ["belge:" + bd + ":"], adim: ["Belge (e-arşiv fatura / serbest meslek makbuzu) gelince “Geldi”, eksik veya hatalıysa “Eksik / hatalı” yapın; Ödemeler'deki Belge sütunu saatlik özetle güncellenir."], not: "" };
    } else if ("kisi" === E.islem) {
      return { ekle: [], kaldir: [], yalnizGorunum: true, adim: [], not: "" };
    } else if ("ugchak" === E.islem) {
      var hk = kodla(E.kod) || "KOD";
      return { ekle: [], kaldir: [], adim: ["Kullanım hakkı bitince içeriği yeni reklamlarda kullanmayın; yayındaki reklamları en geç 15 gün içinde durdurun."], not: "",
        kisiBasi: function (k) {
          var b = E.bitis;
          if (!/^\d{4}-\d{2}-\d{2}$/.test(b || "")) { var es = (k.tags || []).filter(function (t) { return t.toLowerCase().indexOf("ugchak:" + hk.toLowerCase() + ":") === 0; }).map(function (t) { return t.split(":")[2]; }).sort().pop(); b = ayEkle(es || bugun(), E.ay); }
          return { ekle: ["ugchak:" + hk + ":" + b], onek: ["ugchak:" + hk + ":"] };
        } };
    }
    return { ekle: a, kaldir: e, adim: i, not: n };
  }

  /* Kişiye özel etkin liste: önek kaldırma (aynı paket/talep için eski etiket) ve tür/adet taşıma */
  function etkin(kur, tags, k) {
    tags = tags || [];
    var ekle = kur.ekle.slice(), kaldir = kur.kaldir.slice(), onek = (kur.onek || []).slice();
    if (kur.kisiBasi && k) { var kb = kur.kisiBasi(k) || {}; ekle = ekle.concat(kb.ekle || []); onek = onek.concat(kb.onek || []); }
    onek.forEach(function (o) { tags.forEach(function (t) { if (t.indexOf(o) === 0 && ekle.indexOf(t) < 0 && kaldir.indexOf(t) < 0) kaldir.push(t); }); });
    if (kur.tasi) {
      var eski = tags.filter(function (t) { return onek.some(function (o) { return t.indexOf(o) === 0; }); }).map(function (t) { return t.split(":"); }).filter(function (p) { return p.length > 4; }).sort(function (x, y) { return x[3] < y[3] ? -1 : 1; })[0];
      if (eski) ekle = ekle.map(function (t) { return t.split(":").length === 4 ? t + ":" + eski.slice(4).join(":") : t; });
    }
    return {
      ekle: ekle, kaldir: kaldir,
      ekl: ekle.filter(function (x) { return tags.indexOf(x) < 0; }),
      kal: kaldir.filter(function (x) { return tags.indexOf(x) > -1; }),
      sonra: tags.filter(function (x) { return kaldir.indexOf(x) < 0; }).concat(ekle.filter(function (x) { return tags.indexOf(x) < 0; }))
    };
  }

  /* ---- Ön kontroller (kişi başına) ---- */
  function kontroller(E, k, kur0) {
    var kur = etkin(kur0, k.tags, k), t = k.tags || [], var_ = function (x) { return t.indexOf(x) > -1; }, L = [];
    function ek(d, m) { L.push({ d: d, m: m }); } // d: ok | uyari | dur | bilgi
    if ("onay" === E.islem && "ugc" === E.prog) {
      var_("basvuru:ugc") ? ek("ok", "Kişide <code>basvuru:ugc</code> var; doğru program") : ek("dur", "Kişide <code>basvuru:ugc</code> yok; bu kişi UGC başvurusu yapmamış görünüyor");
      var_("b-saglik:degil") ? ek("ok", "Sağlık meslek mensubu değil beyanı var") : ek("uyari", "Sağlık meslek mensubu değil beyanı (<code>b-saglik:degil</code>) bulunamadı; başvuruyu kontrol edin");
      ek("ok", "<code>uzman</code> etiketi eklenmeyecek (UGC hesabına eklenmez)");
    } else if ("onay" === E.islem) {
      var_("uzmanbekliyor") ? ek("ok", "Kişide <code>uzmanbekliyor</code> var") : ek("dur", "Kişide <code>uzmanbekliyor</code> yok. Önce “E-postayla gelen başvuruyu kuyruğa al” işlemini uygulayın");
      var bp = t.filter(function (x) { return x.indexOf("basvuru:") === 0; }).map(function (x) { return x.slice(8); });
      if (bp.length && bp.indexOf(E.prog) < 0 && !(E.prog === "hekim" && bp.indexOf("kurum") > -1) && !(E.prog === "kurum" && bp.indexOf("hekim") > -1)) ek("dur", "Program uyuşmuyor: kişinin başvurusu <code>" + esc(bp.join(", ")) + "</code>");
      if ((E.prog === "hekim" || E.prog === "kurum") && !E.kurum) ek("bilgi", "Kurum kodu girilmedi; kişi bağımsız olarak onaylanacak");
    } else if ("kuyruk" === E.islem) {
      if (var_("uzmanbekliyor") || var_("uzmanbasvuru")) ek("uyari", "Kişi zaten başvuru kuyruğunda");
      if (var_("uzmanonayli") || var_("uzman")) ek("dur", "Kişi zaten onaylı bir ortak");
    } else if ("red" === E.islem) {
      if (var_("uzmanonayli") || var_("uzman")) ek("dur", "Kişi onaylı bir ortak; ret yerine “Ortaklığı sonlandır”ı kullanın");
      if (!var_("basvuru:" + E.prog) && !var_("uzmanbekliyor")) ek("uyari", "Kişide bu programa ait başvuru etiketi yok");
    } else if ("paket" === E.islem) {
      if (!E.paket) ek("dur", "Paket kodu girilmedi");
      var acik = t.filter(function (x) { return x.indexOf("gonderim:" + kodla(E.paket).toLowerCase() + ":") === 0; });
      if (acik.length) ek("bilgi", "Bu paket için önceki kayıt: <code>" + esc(acik.join(", ")) + "</code>");
      if (!var_("ortak:influencer") && !var_("uzman") && !var_("uzmanonayli")) ek("uyari", "Kişi onaylı bir ortak görünmüyor");
    } else if ("kodac" === E.islem) {
      var_("infdurum:deneme") ? ek("ok", "Kişi deneme aşamasında") : ek("uyari", "Kişide <code>infdurum:deneme</code> yok; kod zaten açık olabilir");
    } else if ("ekip" === E.islem) {
      if (!E.kurum) ek("dur", "Kurum kodu girilmedi");
    } else if ("cikar" === E.islem) {
      if (!kur.kaldir.some(var_)) ek("uyari", "Kişide kaldırılacak ortaklık etiketi yok");
      if (var_("ortak:ugc")) ek("uyari", "Kişide <code>ortak:ugc</code> var; sitedeki sihirbaz bu etiketi kaldırmaz, gerekirse elle kaldırın");
    } else if ("kargo" === E.islem) {
      if (!E.paket) ek("dur", "Paket kodu girilmedi");
      if (!parca(E.takip) && !parca(E.siparis)) ek("dur", "Takip no veya sipariş no girin");
      var gp = t.filter(function (x) { return x.indexOf("gonderim:" + kodla(E.paket).toLowerCase() + ":") === 0; });
      gp.length ? ek("ok", "Kişide bu paketin gönderim kaydı var: <code>" + esc(gp.join(", ")) + "</code>") : ek("uyari", "Kişide bu paket için <code>gonderim:</code> kaydı yok; paket kodunu kontrol edin");
      if (kur.kal.length) ek("bilgi", "Önceki kayıt değiştirilecek: <code>" + esc(kur.kal.join(", ")) + "</code>");
    } else if ("materyal" === E.islem) {
      if (!kodla(E.no)) ek("dur", "Talep numarası girilmedi");
      if (!t.some(function (x) { return /^kurum:/.test(x); })) ek("uyari", "Kişide <code>kurum:</code> etiketi yok; materyal talepleri kurum hesaplarından gelir");
      kur.kal.length ? ek("bilgi", "Önceki durum kaldırılacak: <code>" + esc(kur.kal.join(", ")) + "</code>") : ek("bilgi", "Bu talep numarası için ilk kayıt");
    } else if ("odeme" === E.islem) {
      var tt = tlSayi(E.tutarlar[kisiAnahtar(k)]);
      if (kalemUgc(E)) {
        var uk = ugcKod(E).toLowerCase(), isler = t.filter(function (x) { return x.toLowerCase().indexOf("ugc:" + uk + ":") === 0; }).sort(function (a, b) { return a.split(":")[3] < b.split(":")[3] ? -1 : 1; });
        if (!uk) ek("dur", "UGC iş kodu yok (kalem veya kod parametresi)");
        else if (!isler.length) ek("dur", "Kişide <code>ugc:" + esc(uk.toUpperCase()) + ":…</code> iş kaydı yok");
        else { var son = isler[isler.length - 1].split(":")[2]; son === "onaylandi" ? ek("ok", "İş onaylanmış; ödeme kaydı yapılabilir") : son === "odendi" ? ek("dur", "Bu iş zaten ödendi olarak işaretli") : ek("uyari", "İşin son aşaması <code>" + esc(son) + "</code>; genelde ödeme onaydan sonra yapılır"); }
        if (!(tt > 0)) ek("bilgi", "Tutar girilmedi; yalnızca aşama “Ödendi” yapılır");
      } else {
        tt > 0 ? ek("ok", "Ödenen tutar: <b>₺" + tt.toLocaleString("tr-TR", { minimumFractionDigits: 2 }) + "</b>") : ek("dur", "Bu kişi için ödenen tutarı girin");
        if (!var_("uzman") && !var_("uzmanonayli") && !var_("ortak:influencer")) ek("uyari", "Kişi onaylı bir ortak görünmüyor");
        var od = t.filter(function (x) { return x.indexOf("odeme:") === 0; });
        if (od.length) ek("bilgi", "Önceki ödeme kayıtları: <code>" + esc(od.join(", ")) + "</code>");
      }
    } else if ("siparis" === E.islem) {
      if (!E.paket) ek("dur", "Paket kodu girilmedi");
      var gs = t.filter(function (x) { return x.indexOf("gonderim:" + kodla(E.paket).toLowerCase() + ":") === 0; });
      gs.length ? ek("ok", "Paket kaydı: <code>" + esc(gs.join(", ")) + "</code>") : ek("uyari", "Kişide bu paket için <code>gonderim:</code> kaydı yok");
      if (t.some(function (x) { return x.indexOf("gonderimsip:" + kodla(E.paket).toLowerCase() + ":") === 0; })) ek("uyari", "Bu paket için zaten bir sipariş numarası kayıtlı");
      ek("bilgi", "Etiket değişmez; yalnızca tamamlanmamış bir taslak sipariş hazırlanır");
    } else if ("icerik" === E.islem) {
      var ics = t.filter(function (x) { return x.toLowerCase().indexOf("icerik:") === 0; });
      if (!String(E.icsec[kisiAnahtar(k)] || E.no || "")) ek("dur", ics.length ? "Aşağıdan durumu değişecek içeriği seçin" : "Kişide içerik etiketi yok; onay e-postasındaki içerik numarasını girin");
      if (!var_("ortak:influencer") && !var_("ortak:ugc") && !var_("uzman")) ek("uyari", "Kişi influencer/ortak görünmüyor");
      if (E.url && !urlTemiz(E.url)) ek("dur", "Bağlantı geçersiz; http(s) ile başlayan tam adresi yapıştırın");
      else if (urlTemiz(E.url)) ek("ok", "Bağlantı kaydedilecek; içerik kütüphanesinde “Aç” ile açılır");
      else ek("bilgi", "Bağlantı girilmedi; içerik kütüphanesinde “Bağlantı e-postada” yazmaya devam eder");
    } else if ("ugchak" === E.islem) {
      if (!kodla(E.kod)) ek("dur", "UGC iş kodu girilmedi");
      else if (!t.some(function (x) { return x.toLowerCase().indexOf("ugc:" + kodla(E.kod).toLowerCase() + ":") === 0; })) ek("uyari", "Kişide bu koda ait UGC işi yok");
      if (kur.kal.length) ek("bilgi", "Önceki bitiş değiştirilecek: <code>" + esc(kur.kal.join(", ")) + "</code>");
    } else if ("belge" === E.islem) {
      if (!/^\d{4}-\d{2}$/.test(E.donem || "")) ek("bilgi", "Dönem girilmedi; bu ay (" + esc(buAy()) + ") kullanılacak");
      if (!var_("uzmanmod:nakit") && !var_("ortak:influencer")) ek("uyari", "Kişi nakit hakediş alan bir ortak görünmüyor");
      var eb = t.filter(function (x) { return x.indexOf("belge:") === 0; });
      eb.length ? ek("bilgi", "Kayıtlı belge durumları: <code>" + esc(eb.join(", ")) + "</code>") : ek("bilgi", "Bu kişi için ilk belge kaydı");
    } else if ("ugcis" === E.islem) {
      if (!kodla(E.kod)) ek("dur", "UGC iş kodu girilmedi");
      if (!var_("ortak:ugc")) ek("uyari", "Kişide <code>ortak:ugc</code> yok");
    }
    if (kur0.yalnizGorunum) return L;
    if (!kur0.yalnizTaslak && !kur.ekl.length && !kur.kal.length && !L.some(function (x) { return x.d === "dur"; })) ek("dur", "Değişecek etiket yok");
    var zaten = kur.ekle.filter(var_), yok = kur.kaldir.filter(function (x) { return !var_(x); });
    if (zaten.length && zaten.length === kur.ekle.length && !kur.kaldir.some(var_)) ek("dur", "Tüm etiketler zaten uygulanmış; değişecek bir şey yok");
    else if (zaten.length) ek("bilgi", "Zaten var, yeniden eklenmez: <code>" + esc(zaten.join(", ")) + "</code>");
    if (yok.length && kur0.kaldir.length && kur.kaldir.length && yok.length < kur.kaldir.length) ek("bilgi", yok.length + " kaldırılacak etiket kişide zaten yok");
    var ilet = k.emailMarketingConsent && k.emailMarketingConsent.marketingState;
    if (ilet && ilet !== "SUBSCRIBED" && ("onay" === E.islem)) ek("bilgi", "Ticari ileti izni yok; hoş geldin e-postası yalnızca işlem bildirimi olarak gider");
    return L;
  }

  var SORGU = "query($ids:[ID!]!){nodes(ids:$ids){... on Customer{id displayName email tags emailMarketingConsent{marketingState}}}}";
  var ARA = "query($q:String!){customers(first:5,query:$q){nodes{id displayName email tags emailMarketingConsent{marketingState}}}}";

  function durumYazi(d) { return { ok: '<b class="mwis-d mwis-d-ok">Geçti</b>', uyari: '<b class="mwis-d mwis-d-uyari">Dikkat</b>', dur: '<b class="mwis-d mwis-d-dur">Durdu</b>', bilgi: '<b class="mwis-d mwis-d-bilgi">Bilgi</b>' }[d]; }
  function durumPill(d) { return { ok: '<span class="pill pill-success">Geçti</span>', uyari: '<span class="pill pill-warning">Dikkat</span>', dur: '<span class="pill pill-critical">Durdu</span>', bilgi: '<span class="pill pill-info">Bilgi</span>' }[d]; }
  function etiketler(l, cls, on) { return l.length ? '<div class="mwis-tags">' + l.map(function (x) { return '<span class="' + cls + '">' + (on || "") + esc(x) + "</span>"; }).join("") + "</div>" : '<p class="muted mwis-sm">Yok</p>'; }
  function sec(id, liste, v) { return '<select id="' + id + '">' + liste.map(function (a) { return '<option value="' + esc(a[0]) + '"' + (a[0] === v ? " selected" : "") + ">" + esc(a[1]) + "</option>"; }).join("") + "</select>"; }
  function alan(id, et, ic, ipucu) { return '<label class="mwis-f" for="' + id + '"><span>' + et + (ipucu ? ' <i class="muted">' + ipucu + "</i>" : "") + '</span><div class="mw-input' + (ic.indexOf("<select") === 0 ? " mw-select" : "") + '">' + ic + "</div></label>"; }

  var CSS = '<style id="mwis-css">.mwis-tags{display:flex;flex-wrap:wrap;gap:6px}.mwis-tags span{font:600 12px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;padding:3px 9px;border-radius:8px;background:#f1ecf6;color:var(--ink2)}.mwis-tags .ek{background:var(--ok-soft);color:var(--ok)}.mwis-tags .ka{background:var(--bad-soft);color:var(--bad);text-decoration:line-through}' +
    '.mwis-g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}.mwis-g h4{margin:0 0 8px;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}' +
    '.mwis-k{display:grid;gap:8px;margin:0;padding:0;list-style:none}.mwis-k li{display:flex;gap:10px;align-items:flex-start}.mwis-k li .pill{flex:none;min-width:58px;justify-content:center}' +
    '.mwis-kisi{display:flex;gap:14px;align-items:center;flex-wrap:wrap}.mwis-kisi .av{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:var(--brand-soft);color:var(--brand-strong);font-weight:800}' +
    '.mwis-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px}.mwis-f{display:grid;gap:6px;font-weight:600;font-size:13px}.mwis-f i{font-weight:400;font-style:normal}' +
    '.mwis-bar{display:flex;flex-wrap:wrap;gap:10px;align-items:center}.mwis-sm{font-size:12.5px}.mwis-src{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--accent);font-weight:800}' +
    '.mwis-adim{margin:0;padding-left:18px;display:grid;gap:4px}.mwis-son{padding:12px 16px;border-radius:14px;background:var(--ok-soft);color:var(--ok);font-weight:700}.mwis-son.bad{background:var(--bad-soft);color:var(--bad)}' +
    '.mwis-ic{border:1px solid var(--line);border-radius:14px;padding:10px 14px;display:grid;gap:6px;margin:0}.mwis-ic legend{padding:0 6px}' +
    '.mwis-kart{display:flex;flex-direction:column;gap:20px}.mwis-kisi .av{width:48px;height:48px;background:var(--accent);color:#fff;font-weight:700}.mwis-ad{font-size:17px}' +
    '.mwis-g{gap:16px}.mwis-kut{border:1px solid var(--line);border-radius:16px;padding:16px}.mwis-kb{font-size:11.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);margin:0 0 10px}' +
    '.mwis-kut-ek{border-color:#bfe3cf;background:#f4fbf7}.mwis-kut-ek .mwis-kb{color:var(--ok)}.mwis-kut-ka{border-color:#f1c9c4;background:#fdf6f5}.mwis-kut-ka .mwis-kb{color:var(--bad)}' +
    '.mwis-tags span{padding:4px 10px;font-size:12.5px;background:var(--s2);color:var(--brand-strong)}' +
    '.mwis-kon{border:0;background:var(--s2);padding:16px 18px}.mwis-k li{align-items:baseline}.mwis-d{flex:none;min-width:64px;font-weight:700}.mwis-d-ok{color:var(--ok)}.mwis-d-uyari,.mwis-d-bilgi{color:var(--warn)}.mwis-d-dur{color:var(--bad)}.mwis-k code{font-size:12.5px}' +
    '.mwis-adimk{background:#fff}.mwis-adimk .mwis-adim{font-size:13.5px}' +
    '.mwis-alt{display:flex;flex-wrap:wrap;align-items:center;gap:12px;border-top:1px solid var(--line);padding-top:18px}.mwis-sonra{flex:1 1 260px;font-size:13px;color:var(--muted);display:flex;flex-wrap:wrap;gap:6px;align-items:center}.mwis-sonra .mwis-tags{display:contents}.mwis-uygula{min-height:46px;padding:0 26px}' +
    '.mwis-banner{display:flex;flex-wrap:wrap;align-items:center;gap:12px;padding:16px 20px;border-radius:18px;background:var(--ok-soft);color:var(--ok)}.mwis-banner b{flex:1 1 300px}.mwis-banner .btn{border-color:#bfe3cf}.mwis-banner.bad{background:var(--bad-soft);color:var(--bad)}.mwis-banner.bad .btn{border-color:#f1c9c4}' +
    '.mwis-ozet{display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px;font-size:13.5px}.mwis-ozet .btn{margin-left:auto}' +
    '.mwis-gec-h{padding:18px 24px 8px;display:flex;flex-wrap:wrap;align-items:center;gap:10px}.mwis-gec-h h2{margin:0;flex:1;font-size:19px}.mwis-gec-h span{font-size:13px}' +
    '.mwis-gt th{font-size:11.5px;letter-spacing:.06em;text-transform:uppercase}.mwis-snc{font-weight:700}.mwis-snc-ok{color:var(--ok)}.mwis-snc-uyari{color:var(--warn)}.mwis-snc-hata{color:var(--bad)}' +
    '@media(max-width:820px){.mwis-g{grid-template-columns:1fr}.mwis-alt .btn{flex:1 1 auto}}</style>';

  function parametreler() {
    var q = {}, h = (location.hash || "").split("?")[1] || "";
    new URLSearchParams(h).forEach(function (v, k) { q[k] = v; });
    if (q.islem === "ugc") q.islem = "ugcis";
    if (q.islem === "ret") q.islem = "red";
    return {
      islem: q.islem || "onay", prog: q.prog || "diyetisyen", ids: (q.ids || q.id || "").split(/[\s,;]+/).filter(Boolean),
      kurum: q.kurum || "", krol: q.krol || "hekim", paket: q.paket || "", durum: q.durum || ({ ugcis: "onaylandi", materyal: "hazir", icerik: "onay", belge: "geldi" }[q.islem] || "onay"),
      firma: q.firma || "", takip: q.takip || "", siparis: q.siparis || "", no: q.no || "", tur: q.tur || "", adet: q.adet || "",
      kalem: q.kalem || "", donem: q.donem || "", belge: q.belge || "", platform: q.platform || "", bitis: q.bitis || "", url: q.url || "",
      tutarHam: q.tutar || "", tutarlar: {}, icsec: {}, varyant: {},
      tarih: q.tarih || bugun(), kod: q.kod || "", ucret: q.ucret || "", ay: q.ay || "12", kaynak: q.kaynak || "", donus: q.donus || ""
    };
  }

  var durum = null; // {E, kisiler, sonuc, yukleniyor, hata, uygulandi}

  async function kisileriGetir(E, gql) {
    var gids = [], aramalar = [];
    E.ids.forEach(function (x) { if (x.indexOf("@") > -1) aramalar.push(x); else if (/\d/.test(x)) gids.push(gid(x)); });
    var L = [];
    if (gids.length) {
      var d = await gql(SORGU, { ids: gids });
      (d.nodes || []).forEach(function (n, i) { L.push(n && n.id ? n : { yok: true, id: gids[i] }); });
    }
    for (var j = 0; j < aramalar.length; j++) {
      var r = await gql(ARA, { q: "email:" + JSON.stringify(aramalar[j]) });
      var bul = (r.customers.nodes || []).filter(function (c) { return String(c.email || "").toLowerCase() === aramalar[j].toLowerCase(); })[0];
      L.push(bul || { yok: true, id: aramalar[j] });
    }
    return L;
  }

  function yapan() {
    return Promise.resolve().then(function () { return window.shopify && shopify.user ? shopify.user() : null; }).then(function (u) {
      return (u && (u.name || [u.firstName, u.lastName].filter(Boolean).join(" "))) || "Yönetici";
    }).catch(function () { return "Yönetici"; });
  }

  function islemAdi(E) {
    var a = ad(ISLEMLER, E.islem);
    if (E.islem === "onay" || E.islem === "red" || E.islem === "kuyruk") a = { onay: "Başvuru onayı", red: "Başvuru reddi", kuyruk: "Kuyruğa alma" }[E.islem] + " · " + ad(PROG, E.prog);
    if (E.islem === "paket") a = "Paket " + kodla(E.paket) + " · " + ad(PAKET_DURUM, E.durum);
    if (E.islem === "kargo") a = "Paket " + kodla(E.paket) + " · kargo takip";
    if (E.islem === "materyal") a = "Materyal talebi " + kodla(E.no) + " · " + ad(MAT_DURUM, E.durum);
    if (E.islem === "odeme") a = kalemUgc(E) ? "UGC ödemesi · " + ugcKod(E) : "Hakediş ödemesi · " + (/^\d{4}-\d{2}$/.test(E.donem) ? E.donem : buAy());
    if (E.islem === "siparis") a = "0 TL gönderim siparişi · " + kodla(E.paket);
    if (E.islem === "icerik") a = "İçerik · " + ad(IC_DURUM, E.durum);
    if (E.islem === "kisi") a = "Kişi genel görünümü";
    if (E.islem === "belge") a = "Hakediş belgesi · " + (/^\d{4}-\d{2}$/.test(E.donem) ? E.donem : buAy()) + " · " + ad(BELGE_DURUM, E.durum);
    if (E.islem === "ugchak") a = "UGC " + kodla(E.kod) + " · kullanım hakkı";
    if (E.islem === "ugcis") a = "UGC " + kodla(E.kod) + " · " + ad(UGC_DURUM, E.durum);
    return a;
  }

  var PROG_AD = { diyetisyen: "Diyetisyen", influencer: "Influencer", hekim: "Hekim", kurum: "Kurum", ugc: "UGC" };
  function eylemBasligi(E) {
    var pk = kodla(E.paket), p = PROG_AD[E.prog] || "";
    switch (E.islem) {
      case "onay": return p + " başvurusunu onayla";
      case "red": return p + " başvurusunu reddet";
      case "kuyruk": return p + " başvurusunu kuyruğa al";
      case "paket": return "Paket " + pk + " durumunu güncelle";
      case "kargo": return "Paket " + pk + " kargo takibini kaydet";
      case "siparis": return "Paket " + pk + " için 0 TL sipariş hazırla";
      case "materyal": return E.durum === "yeni" ? "Materyal talebini kaydet" : "Materyal talebini güncelle";
      case "odeme": return kalemUgc(E) ? "UGC ödemesini kaydet" : "Hakediş ödemesini kaydet";
      case "icerik": return "İçerik durumunu güncelle";
      case "ugcis": return "UGC işi " + kodla(E.kod) + " aşamasını güncelle";
      case "ugchak": return "UGC " + kodla(E.kod) + " kullanım hakkını güncelle";
      case "kodac": return "Influencer kodunu aç";
      case "ekip": return "Kuruma kişi ekle";
      case "cikar": return "Ortaklığı sonlandır";
      case "kisi": return "Kişi genel görünümü";
      case "belge": return "Hakediş belgesi durumunu kaydet";
    }
    return ad(ISLEMLER, E.islem);
  }
  var KAYNAK_AD = { basvurular: "Başvurular", odemeler: "Ödemeler", gonderimler: "Gönderimler", sihirbaz: "İşlem sihirbazı", yapilacaklar: "Yapılacaklar" };
  /* app.js başlığını (üst satır, h1, açıklama) seçili işleme göre günceller; Preact düğümleri korunur, yalnız metin değişir. */
  function basligiGuncelle(kap, E) {
    try {
      var bas = kap.closest(".mw-main"), hd = bas && bas.querySelector(".mw-head");
      if (!hd) return;
      var ey = hd.querySelector(".eyebrow"), h1 = hd.querySelector(".mw-h1"), ld = hd.querySelector(".mw-lead");
      var secili = !!(E.kaynak || (durum.kisiler && durum.kisiler.length));
      var k = String(E.kaynak || ""), kAd = KAYNAK_AD[k.toLowerCase()] || k;
      // Preact'in tuttuğu metin düğümünün değeri değiştirilir; sayfa değişince Preact kendi metnini geri yazar.
      var yaz1 = function (el, t) { if (!el) return; if (el.childNodes.length === 1 && el.firstChild.nodeType === 3) el.firstChild.nodeValue = t; else el.textContent = t; };
      yaz1(ey, E.kaynak ? "Sitedeki yönetici panelinden geldi · " + kAd : "Yönetim");
      yaz1(h1, secili ? eylemBasligi(E) : "İşlemler");
      yaz1(ld, secili ? "Uygula'ya basmadan hiçbir şey değişmez. Etiketler doğrudan müşteri kaydına yazılır; kopyalayıp yapıştırmanız gerekmez." : "Etiket işlemlerini önizleyin, ön kontrolleri görün ve tek tıkla uygulayın.");
    } catch (e) {}
  }

  function gecmisCiz() {
    var g = (oku(GECMIS) || []).filter(function (x) { return Date.now() - x.t < 7 * 864e5; });
    var sat = g.slice(0, 40).map(function (x) {
      var z = new Date(x.t), d0 = new Date(); d0.setHours(0, 0, 0, 0);
      var fark = Math.round((new Date(z.getFullYear(), z.getMonth(), z.getDate()) - d0) / 864e5);
      var gun = fark === 0 ? "Bugün" : fark === -1 ? "Dün" : z.toLocaleDateString("tr-TR", { day: "numeric", month: "short" });
      var ton = x.ok ? "ok" : x.uyari ? "uyari" : "hata";
      return "<tr><td>" + gun + " " + z.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }) + "</td><td>" + esc(x.kisi) + "</td><td>" + esc(x.islem) + "</td><td>" + esc(x.yapan) + '</td><td class="mwis-snc mwis-snc-' + ton + '">' + esc(x.sonuc) + "</td></tr>";
    }).join("");
    return '<section class="card mw-section mw-p0 mwis-gec"><div class="mwis-gec-h"><h2 class="mw-h2 disp">İşlem geçmişi</h2><span class="muted" title="Geçmiş bu tarayıcıda tutulur; başka cihazda görünmez.">Son 7 gün · ' + g.length + " işlem</span></div>" +
      (sat ? '<div class="mw-table-wrap"><table class="mw-table mwis-gt"><thead><tr><th>Zaman</th><th>Kişi</th><th>İşlem</th><th>Yapan</th><th>Sonuç</th></tr></thead><tbody>' + sat + "</tbody></table></div>" : '<p class="muted" style="padding:4px 24px 20px;margin:0">Henüz işlem yok. Geçmiş bu tarayıcıda tutulur.</p>') + "</section>";
  }

  function formCiz(E) {
    var f = alan("mwis-islem", "İşlem", sec("mwis-islem", ISLEMLER, E.islem));
    if (["onay", "red", "kuyruk"].indexOf(E.islem) > -1) f += alan("mwis-prog", "Program", sec("mwis-prog", PROG, E.prog));
    if ((E.islem === "onay" && (E.prog === "hekim" || E.prog === "kurum")) || E.islem === "ekip") f += alan("mwis-kurum", "Kurum kodu", '<input id="mwis-kurum" value="' + esc(E.kurum) + '" placeholder="Örn. BURSASEHIR" autocomplete="off">', E.islem === "onay" ? "kuruma bağlıysa" : "");
    if (E.islem === "ekip") f += alan("mwis-krol", "Kurumdaki rolü", sec("mwis-krol", KROL, E.krol));
    if (E.islem === "paket") f += alan("mwis-paket", "Paket kodu", '<input id="mwis-paket" value="' + esc(E.paket) + '" autocomplete="off">') + alan("mwis-durum", "Yeni durum", sec("mwis-durum", PAKET_DURUM, E.durum)) + alan("mwis-tarih", "Tarih", '<input type="date" id="mwis-tarih" value="' + esc(E.tarih) + '">');
    if (E.islem === "ugcis") f += alan("mwis-kod", "UGC iş kodu", '<input id="mwis-kod" value="' + esc(E.kod) + '" autocomplete="off">') + alan("mwis-durum", "Yeni durum", sec("mwis-durum", UGC_DURUM, E.durum)) + alan("mwis-tarih", "Tarih", '<input type="date" id="mwis-tarih" value="' + esc(E.tarih) + '">') +
      (E.durum === "onaylandi" || E.durum === "odendi" ? alan("mwis-ucret", "Ücret (TL)", '<input type="number" min="0" id="mwis-ucret" value="' + esc(E.ucret) + '">', "isteğe bağlı") : "") + (E.durum === "onaylandi" ? alan("mwis-ay", "Kullanım hakkı (ay)", '<input type="number" min="1" id="mwis-ay" value="' + esc(E.ay) + '">') : "");
    if (E.islem === "kargo") f += alan("mwis-paket", "Paket kodu", '<input id="mwis-paket" value="' + esc(E.paket) + '" autocomplete="off">') + alan("mwis-firma", "Kargo firması", sec("mwis-firma", FIRMA, E.firma || "yurtici")) + alan("mwis-takip", "Takip no", '<input id="mwis-takip" value="' + esc(E.takip) + '" autocomplete="off">') + alan("mwis-siparis", "0 TL sipariş no", '<input id="mwis-siparis" value="' + esc(E.siparis) + '" placeholder="#1234" autocomplete="off">', "isteğe bağlı");
    if (E.islem === "materyal") f += alan("mwis-no", "Talep no", '<input id="mwis-no" value="' + esc(E.no) + '" autocomplete="off">') + alan("mwis-durum", "Yeni durum", sec("mwis-durum", MAT_DURUM, E.durum)) + alan("mwis-tarih", "Tarih", '<input type="date" id="mwis-tarih" value="' + esc(E.tarih) + '">') + alan("mwis-tur", "Materyal türü", '<input id="mwis-tur" value="' + esc(E.tur) + '" placeholder="brosur+poster" autocomplete="off">', "ilk kayıtta") + alan("mwis-adet", "Adet", '<input type="number" min="1" id="mwis-adet" value="' + esc(E.adet) + '">', "ilk kayıtta");
    if (E.islem === "odeme") f += alan("mwis-kalem", "Kalem", '<input id="mwis-kalem" value="' + esc(E.kalem || "hakedis") + '" placeholder="hakedis veya UGC iş kodu" autocomplete="off">', "hakedis / UGC iş kodu") + (kalemUgc(E) ? "" : alan("mwis-donem", "Dönem", '<input type="month" id="mwis-donem" value="' + esc(/^\d{4}-\d{2}$/.test(E.donem) ? E.donem : buAy()) + '">') + alan("mwis-belge", "Belge no", '<input id="mwis-belge" value="' + esc(E.belge) + '" autocomplete="off">', "isteğe bağlı")) + (kalemUgc(E) ? alan("mwis-tarih", "Ödeme tarihi", '<input type="date" id="mwis-tarih" value="' + esc(E.tarih) + '">') : "");
    if (E.islem === "siparis") f += alan("mwis-paket", "Paket kodu", '<input id="mwis-paket" value="' + esc(E.paket) + '" autocomplete="off">');
    if (E.islem === "icerik") f += alan("mwis-durum", "Yeni durum", sec("mwis-durum", IC_DURUM, E.durum)) + alan("mwis-platform", "Platform", sec("mwis-platform", [["", "Etiketteki gibi"]].concat(PLATFORM), E.platform)) + alan("mwis-no", "İçerik no", '<input id="mwis-no" value="' + esc(E.no) + '" placeholder="I…" autocomplete="off">', "listede yoksa") + alan("mwis-url", "Bağlantı", '<input id="mwis-url" type="url" value="' + esc(E.url) + '" placeholder="https://…" autocomplete="off">', "e-postadaki paylaşım bağlantısı · isteğe bağlı");
    if (E.islem === "belge") f += alan("mwis-donem", "Dönem", '<input type="month" id="mwis-donem" value="' + esc(/^\d{4}-\d{2}$/.test(E.donem) ? E.donem : buAy()) + '">') + alan("mwis-durum", "Belge durumu", sec("mwis-durum", BELGE_DURUM, E.durum));
    if (E.islem === "ugchak") f += alan("mwis-kod", "UGC iş kodu", '<input id="mwis-kod" value="' + esc(E.kod) + '" autocomplete="off">') + alan("mwis-bitis", "Yeni bitiş", '<input type="date" id="mwis-bitis" value="' + esc(E.bitis) + '">', "boşsa mevcut bitiş + ay") + alan("mwis-ay", "Uzatma (ay)", '<input type="number" min="1" id="mwis-ay" value="' + esc(E.ay) + '">');
    f += alan("mwis-ids", "Kişiler", '<input id="mwis-ids" value="' + esc(E.ids.join(", ")) + '" placeholder="Müşteri no veya e-posta, virgülle">', "birden çok olabilir");
    if (!formAcikMi(E)) return '<div class="mwis-ozet"><span class="muted">İşlem: <b>' + esc(islemAdi(E)) + "</b>" + (E.ids.length ? " · " + E.ids.length + " kişi" : "") + '</span><button type="button" class="btn btn-tertiary" data-mwis="form">İşlemi veya kişileri değiştir</button></div>';
    return '<section class="card mw-section"><div class="mwis-form">' + f + '</div><div class="mwis-bar"><button type="button" class="btn btn-secondary" data-mwis="onizle">Önizle</button><span class="muted mwis-sm">Önizleme hiçbir şeyi değiştirmez.</span>' + (E.kaynak && durum.formAcik ? '<button type="button" class="btn btn-tertiary" data-mwis="formkapat" style="margin-left:auto">Formu gizle</button>' : "") + "</div></section>";
  }

  /* Bağlantıyla gelen ve ek bilgi istemeyen işlemlerde form gizlenir (tasarım: doğrudan kişi kartı). */
  function ekBilgiGerekli(E) {
    if (E.islem === "kargo") return !E.takip && !E.siparis;
    if (E.islem === "ekip") return !E.kurum;
    if (E.islem === "materyal") return E.durum === "yeni" && !E.tur;
    if (E.islem === "ugcis" || E.islem === "ugchak") return !E.kod;
    if (E.islem === "paket" || E.islem === "siparis") return !E.paket;
    return false;
  }
  function formAcikMi(E) {
    if (durum.formAcik != null) return durum.formAcik;
    if (!E.kaynak || !E.ids.length || ekBilgiGerekli(E)) return true;
    if (!durum.kisiler) return false;
    return durum.kisiler.some(function (k) { return k.yok; });
  }

  function kisiKart(E, k, kur) {
    if (k.yok) return '<section class="card mw-section"><div class="mwis-kisi"><b>' + esc(sayi(k.id)) + '</b><span class="pill pill-critical">Müşteri bulunamadı</span></div></section>';
    var K = kontroller(E, k, kur), dur = K.some(function (x) { return x.d === "dur"; });
    var ef = etkin(kur, k.tags, k), sonra = ef.sonra, ekl = ef.ekl, kal = ef.kal;
    var ilk = String(k.displayName || k.email || "?").trim().split(/\s+/).map(function (x) { return x.charAt(0); }).slice(0, 2).join("").toLocaleUpperCase("tr-TR");
    var s = durum.sonuc && durum.sonuc[k.id];
    var tek = durum.kisiler && durum.kisiler.length === 1 && !kur.yalnizGorunum && !kur.yalnizTaslak;
    var adim = tek && (kur.adim.length || kur.not) ? '<div class="mwis-kut mwis-adimk"><div class="mwis-kb">Sonraki adımlar</div>' + (kur.adim.length ? '<ol class="mwis-adim">' + kur.adim.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ol>" : "") + (kur.not ? '<p class="muted" style="margin:6px 0 0">' + kur.not + "</p>" : "") + "</div>" : "";
    var alt = "";
    if (!kur.yalnizGorunum) {
      alt = '<div class="mwis-alt"><div class="mwis-sonra"><span>İşlemden sonra:</span> ' + etiketler(sonra, "") + "</div>";
      if (tek) {
        var uy = !dur && !(s && s.ok);
        alt += '<button type="button" class="btn btn-secondary" data-mwis="vazgec">Vazgeç</button><button type="button" class="btn btn-primary mwis-uygula" data-mwis="uygula"' + (uy && !durum.calisiyor ? "" : " disabled") + ">" + (durum.calisiyor ? "Uygulanıyor…" : "Uygula") + "</button>";
      }
      alt += "</div>";
    }
    return '<section class="card mw-section mwis-kart" data-kisi="' + esc(k.id) + '"><div class="mwis-kisi"><span class="av">' + esc(ilk) + '</span><div style="flex:1 1 220px;min-width:0"><b class="mwis-ad">' + esc(k.displayName || k.email) + '</b><div class="muted mwis-sm">Müşteri #' + esc(sayi(k.id)) + " · " + esc(k.email || "e-posta yok") + '</div></div><a class="btn btn-secondary" href="shopify:admin/customers/' + esc(sayi(k.id)) + '" target="_top">Müşteri kaydını aç</a>' + (dur ? '<span class="pill pill-critical">Ön kontrolde durdu</span>' : "") + "</div>" +
      (kur.yalnizGorunum ? kisiGorunum(k) :
      '<div class="mwis-g"><div class="mwis-kut"><div class="mwis-kb">Şu anki etiketler</div>' + etiketler(k.tags || [], "") + '</div><div class="mwis-kut mwis-kut-ek"><div class="mwis-kb">Eklenecek · ' + ekl.length + "</div>" + etiketler(ekl, "ek", "+ ") + '</div><div class="mwis-kut mwis-kut-ka"><div class="mwis-kb">Kaldırılacak · ' + kal.length + "</div>" + etiketler(kal, "ka") + "</div></div>" +
      '<div class="mwis-kut mwis-kon"><div class="mwis-kb">Ön kontroller</div><ul class="mwis-k">' + K.map(function (x) { return "<li>" + durumYazi(x.d) + "<span>" + x.m + "</span></li>"; }).join("") + "</ul></div>") +
      kisiEk(E, k) + adim + alt +
      (s && !tek ? '<div class="mwis-son' + (s.ok ? "" : " bad") + '">' + esc(s.m) + (s.link ? ' · <a href="' + esc(s.link) + '" target="_top">Taslağı Shopify\'da aç</a>' : "") + "</div>" : "") + "</section>";
  }

  /* Kişiye özel giriş alanları: ödeme tutarı, içerik seçimi */
  function kisiEk(E, k) {
    var key = kisiAnahtar(k), h = "";
    if (E.islem === "odeme") h += '<label class="mwis-f" style="max-width:240px">Ödenen tutar (TL)<div class="mw-input"><input type="number" min="0" step="0.01" data-tutar="' + esc(key) + '" value="' + esc(E.tutarlar[key] || "") + '"></div></label>';
    if (E.islem === "icerik") {
      var ics = (k.tags || []).filter(function (t) { return t.toLowerCase().indexOf("icerik:") === 0; });
      if (ics.length) h += '<fieldset class="mwis-ic"><legend class="eyebrow">Durumu değişecek içerik</legend>' + ics.map(function (t) { var p = t.split(":"), no = p[1].toLowerCase(); return '<label><input type="radio" name="ic-' + esc(key) + '" data-icno="' + esc(key) + '" value="' + esc(no) + '"' + ((E.icsec[key] || E.no.toLowerCase()) === no ? " checked" : "") + "> <code>" + esc(t) + "</code></label>"; }).join("") + "</fieldset>";
    }
    return h;
  }

  /* Kişi genel görünümü: etiket grupları + bu ekrandaki işlemlere kısayollar */
  var GRUP = [["Rol ve ortaklık", /^(uzman$|uzmanonayli$|ortak:|kurum:|kurumrol:|infdurum:|ortaklik:|danisman-onay$)/], ["Başvuru", /^(uzmanbekliyor$|uzmanbasvuru$|basvuru|b-)/], ["Paket ve gönderim", /^(gonderim:|paketdurum:|kargotakip:|gonderimsip:|sozlesme:)/], ["UGC", /^(ugc:|ugchak:|ugcucret:|ugclisans:)/], ["İçerik", /^(icerik:|iceriklink:)/], ["Ödeme", /^(odeme:|belge:)/], ["Materyal", /^materyal:/]];
  function kisiGorunum(k) {
    var t = k.tags || [], kalan = t.slice(), h = '<div class="mwis-g">';
    GRUP.forEach(function (g) { var l = t.filter(function (x) { return g[1].test(x.toLowerCase()); }); kalan = kalan.filter(function (x) { return l.indexOf(x) < 0; }); if (l.length) h += "<div><h4>" + esc(g[0]) + " · " + l.length + "</h4>" + etiketler(l, "") + "</div>"; });
    if (kalan.length) h += "<div><h4>Diğer · " + kalan.length + "</h4>" + etiketler(kalan, "") + "</div>";
    h += "</div>";
    var K = [], low = t.map(function (x) { return x.toLowerCase(); }), ek = function (ad, o) { K.push('<button type="button" class="btn btn-secondary" data-kisa="' + esc(JSON.stringify(o)) + '">' + esc(ad) + "</button>"); };
    var bp = low.filter(function (x) { return x.indexOf("basvuru:") === 0; }).map(function (x) { return x.slice(8); })[0];
    if (low.indexOf("uzmanbekliyor") > -1 || bp) { ek("Başvuruyu onayla", { islem: "onay", prog: bp || "diyetisyen" }); ek("Başvuruyu reddet", { islem: "red", prog: bp || "diyetisyen" }); }
    var pk = {}; low.forEach(function (x) { var p = x.split(":"); if (p[0] === "gonderim" && p[1]) pk[p[1].toUpperCase()] = 1; });
    Object.keys(pk).forEach(function (c) { ek("Paket " + c + " durumu", { islem: "paket", paket: c }); ek("Paket " + c + " takip no", { islem: "kargo", paket: c }); ek("Paket " + c + " 0 TL sipariş", { islem: "siparis", paket: c }); });
    var uj = {}; low.forEach(function (x) { var p = x.split(":"); if (p[0] === "ugc" && p[1]) uj[p[1].toUpperCase()] = 1; });
    Object.keys(uj).forEach(function (c) { ek("UGC " + c + " aşaması", { islem: "ugcis", kod: c }); ek("UGC " + c + " kullanım hakkı", { islem: "ugchak", kod: c }); ek("UGC " + c + " ödendi", { islem: "odeme", kalem: c }); });
    if (low.some(function (x) { return x.indexOf("icerik:") === 0; })) ek("İçerik durumu / bağlantısı", { islem: "icerik", durum: "onay" });
    if (low.indexOf("uzmanmod:nakit") > -1 || low.some(function (x) { return x.indexOf("odeme:") === 0; })) ek("Hakediş belgesi durumu", { islem: "belge", durum: "geldi" });
    var mn = {}; low.forEach(function (x) { var p = x.split(":"); if (p[0] === "materyal" && p[1]) mn[p[1].toUpperCase()] = 1; });
    Object.keys(mn).forEach(function (c) { ek("Materyal " + c + " durumu", { islem: "materyal", no: c }); });
    if (low.some(function (x) { return /^kurum:/.test(x); })) ek("Yeni materyal talebi", { islem: "materyal", durum: "yeni", no: "" });
    if (low.indexOf("infdurum:deneme") > -1) ek("Influencer kodunu aç", { islem: "kodac" });
    if (low.indexOf("uzman") > -1 || low.indexOf("uzmanonayli") > -1) { ek("Hakediş ödemesi", { islem: "odeme", kalem: "hakedis" }); ek("Ortaklığı sonlandır", { islem: "cikar" }); }
    return h + (K.length ? '<div><h4 class="eyebrow" style="margin:0 0 8px">Kısayollar</h4><div class="mwis-bar">' + K.join("") + "</div></div>" : "");
  }

  /* 0 TL sipariş taslağı: ürün seçimi + draftOrderCreate (tamamlanmaz) */
  var URUN_ARA = "query($q:String!){products(first:8,query:$q){nodes{title variants(first:10){nodes{id title price}}}}}";
  var TASLAK = "mutation($input:DraftOrderInput!){draftOrderCreate(input:$input){draftOrder{id name} userErrors{field message}}}";
  function taslakBolum(E) {
    var h = '<section class="card mw-section"><h2 class="mw-h2 disp">Paket ürünleri</h2><div class="mwis-bar"><div class="mw-input" style="flex:1;min-width:220px"><input id="mwis-urunara" value="' + esc(E.urunAra != null ? E.urunAra : (PAKET_AD[kodla(E.paket)] || E.paket)) + '" placeholder="Ürün adı"></div><button type="button" class="btn btn-secondary" data-mwis="ara">Ürün ara</button></div>';
    if (E.urunler) h += E.urunler.length ? '<div class="mwis-k">' + E.urunler.map(function (u) { return u.variants.nodes.map(function (v) { return '<label><input type="checkbox" data-varyant="' + esc(v.id) + '"' + (E.varyant[v.id] ? " checked" : "") + "> " + esc(u.title) + (v.title && v.title !== "Default Title" ? " · " + esc(v.title) : "") + ' <span class="muted mwis-sm">₺' + esc(v.price) + "</span></label>"; }).join(""); }).join("") + "</div>" : '<p class="muted" style="margin:0">Ürün bulunamadı.</p>';
    return h + '<p class="muted mwis-sm" style="margin:0">Seçilen ürünler %100 indirimle (0 TL) taslağa eklenir; müşterinin varsayılan adresi kullanılır. Taslak tamamlanmaz.</p></section>';
  }

  function ciz(kap, gql) {
    var E = durum.E, kur = kurallar(E);
    var h = CSS;
    basligiGuncelle(kap, E);
    h += formCiz(E);
    if (E.toplamNot && E.islem === "odeme") h += '<div class="mw-banner mw-banner-info"><span class="mw-banner-ic">i</span><div>' + esc(E.toplamNot) + "</div></div>";
    if (durum.hata) h += '<div class="mw-banner mw-banner-critical"><span class="mw-banner-ic">!</span><div>' + esc(durum.hata) + "</div></div>";
    if (durum.yukleniyor) h += '<section class="card mw-section"><span class="mw-spin" role="status" aria-label="Yükleniyor"></span></section>';
    var uygun = [];
    if (durum.kisiler) {
      durum.kisiler.forEach(function (k) {
        h += kisiKart(E, k, kur);
        if (!k.yok && !kontroller(E, k, kur).some(function (x) { return x.d === "dur"; }) && !(durum.sonuc && durum.sonuc[k.id] && durum.sonuc[k.id].ok)) uygun.push(k);
      });
      if (kur.yalnizTaslak) h += taslakBolum(E);
      var don = E.donus || SITE + "/pages/uzman-paneli";
      var tek = durum.kisiler.length === 1 && !durum.kisiler[0].yok && !kur.yalnizGorunum && !kur.yalnizTaslak;
      if (tek) {
        var s1 = durum.sonuc && durum.sonuc[durum.kisiler[0].id];
        if (s1) h += '<section class="mwis-banner' + (s1.ok ? "" : " bad") + '"><b>' + esc(s1.m) + '</b><a class="btn btn-secondary" href="' + esc(don) + '" target="_blank" rel="noopener">Yönetici paneline dön</a></section>';
      } else {
      if (kur.adim.length || kur.not) h += '<section class="card mw-section"><h2 class="mw-h2 disp">Sonraki adımlar</h2><ol class="mwis-adim">' + kur.adim.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ol>" + (kur.not ? '<p class="muted" style="margin:0">' + kur.not + "</p>" : "") + "</section>";
      h += '<section class="card mw-section"><div class="mwis-bar"><button type="button" class="btn btn-secondary" data-mwis="vazgec">Vazgeç</button>' +
        (kur.yalnizGorunum ? "" : kur.yalnizTaslak ? '<button type="button" class="btn btn-primary" data-mwis="taslak"' + (uygun.length && Object.keys(E.varyant).length && !durum.calisiyor ? "" : " disabled") + ">" + (durum.calisiyor ? "Hazırlanıyor…" : "Taslak sipariş hazırla" + (durum.kisiler.length > 1 ? " · " + uygun.length + " kişi" : "")) + "</button>" :
        '<button type="button" class="btn btn-primary" data-mwis="uygula"' + (uygun.length && !durum.calisiyor ? "" : " disabled") + ">" + (durum.calisiyor ? "Uygulanıyor…" : "Uygula" + (durum.kisiler.length > 1 ? " · " + uygun.length + " kişi" : "")) + "</button>") +
        (!kur.yalnizGorunum && durum.kisiler.length > uygun.length && !durum.uygulandi ? '<span class="muted mwis-sm">' + (durum.kisiler.length - uygun.length) + " kişi ön kontrolden geçmediği için atlanır.</span>" : "") +
        '<a class="btn btn-tertiary" href="' + esc(don) + '" target="_blank" rel="noopener" style="margin-left:auto">Yönetici paneline dön</a></div></section>';
      }
    }
    h += gecmisCiz();
    kap.innerHTML = h;
    if (durum.kisiler) derinTuket();
    durum.uygun = uygun;
  }

  function formOku(kap) {
    var E = durum.E, v = function (id) { var el = kap.querySelector("#" + id); return el ? el.value : null; };
    ["islem", "prog", "kurum", "krol", "paket", "durum", "tarih", "kod", "ucret", "ay", "firma", "takip", "siparis", "no", "tur", "adet", "kalem", "donem", "belge", "platform", "bitis", "url"].forEach(function (k) { var x = v("mwis-" + k); if (x != null) E[k] = x.trim(); });
    var ids = v("mwis-ids"); if (ids != null) E.ids = ids.split(/[\s,;]+/).filter(Boolean);
    duzelt(E);
  }
  function duzelt(E) {
    var gecerli = { paket: PAKET_DURUM, ugcis: UGC_DURUM, materyal: MAT_DURUM, icerik: IC_DURUM, belge: BELGE_DURUM }[E.islem];
    if (gecerli && !gecerli.some(function (x) { return x[0] === E.durum; })) E.durum = { ugcis: "onaylandi", materyal: "hazir" }[E.islem] || gecerli[0][0];
    if (E.islem === "materyal" && E.durum === "yeni" && !E.no) E.no = yeniNo("M");
    if (E.islem === "belge" && !/^\d{4}-\d{2}$/.test(E.donem || "")) E.donem = buAy();
  }

  async function onizle(kap, gql) {
    durum.hata = ""; durum.sonuc = null; durum.uygulandi = false;
    if (!durum.E.ids.length) { durum.kisiler = null; ciz(kap, gql); return; }
    durum.yukleniyor = true; durum.kisiler = null; ciz(kap, gql);
    try { durum.kisiler = await kisileriGetir(durum.E, gql); } catch (e) { durum.hata = "Müşteriler okunamadı: " + (e.message || e); }
    var E = durum.E;
    if (E.tutarHam && durum.kisiler && !E.tutarInit) {
      E.tutarInit = true;
      var tl = String(E.tutarHam).split(/[,;|]/).map(function (x) { return x.trim(); }).filter(Boolean);
      var var_ = durum.kisiler.filter(function (k) { return !k.yok; });
      if (tl.length === var_.length) var_.forEach(function (k, i) { E.tutarlar[kisiAnahtar(k)] = tlSayi(tl[i]) || ""; });
      else if (var_.length === 1) E.tutarlar[kisiAnahtar(var_[0])] = tlSayi(tl[0]) || "";
      else E.toplamNot = "Bağlantıdaki toplam tutar ₺" + tlSayi(tl[0]).toLocaleString("tr-TR", { minimumFractionDigits: 2 }) + "; her kişinin ödenen tutarını aşağıya girin.";
    }
    durum.yukleniyor = false; ciz(kap, gql);
  }

  async function uygula(kap, gql) {
    if (durum.calisiyor || !durum.uygun || !durum.uygun.length) return;
    durum.calisiyor = true; ciz(kap, gql);
    var E = durum.E, kur = kurallar(E), kim = await yapan(), g = oku(GECMIS) || [];
    durum.sonuc = durum.sonuc || {};
    for (var i = 0; i < durum.uygun.length; i++) {
      var k = durum.uygun[i], ef = etkin(kur, k.tags, k), ekl = ef.ekl, kal = ef.kal;
      var parca = [], vars = { id: k.id };
      if (kal.length) { parca.push("r:tagsRemove(id:$id,tags:$rem){userErrors{field message}}"); vars.rem = kal; }
      if (ekl.length) { parca.push("a:tagsAdd(id:$id,tags:$add){userErrors{field message}}"); vars.add = ekl; }
      var m = "mutation($id:ID!" + (kal.length ? ",$rem:[String!]!" : "") + (ekl.length ? ",$add:[String!]!" : "") + "){" + parca.join(" ") + "}";
      var ok = false, mesaj = "";
      try {
        var d = await gql(m, vars);
        var hata = [].concat((d.r && d.r.userErrors) || [], (d.a && d.a.userErrors) || []);
        if (hata.length) mesaj = "Hata: " + hata.map(function (x) { return x.message; }).join(" | ");
        else { ok = true; mesaj = "Uygulandı · " + new Date().toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }) + (kur.not ? " · " + kur.not.replace(/<[^>]+>/g, "") : ""); }
      } catch (e) { mesaj = "Hata: " + (e.message || e); }
      durum.sonuc[k.id] = { ok: ok, m: mesaj };
      g.unshift({ t: Date.now(), kisi: k.displayName || k.email, islem: islemAdi(E), yapan: kim, sonuc: ok ? "Uygulandı" : "Hata", ok: ok });
    }
    (durum.kisiler || []).forEach(function (k) {
      if (k.yok || durum.uygun.indexOf(k) > -1) return;
      var d1 = kontroller(E, k, kur).filter(function (x) { return x.d === "dur"; })[0];
      if (d1) g.unshift({ t: Date.now(), kisi: k.displayName || k.email, islem: islemAdi(E), yapan: kim, sonuc: "Ön kontrolde durdu: " + String(d1.m).replace(/<[^>]+>/g, ""), ok: false, uyari: true });
    });
    yaz(GECMIS, g.slice(0, 200));
    // Son durumu kayıttan yeniden oku (Flow'un eklediği etiketler de görünsün diye).
    try { var yeni = await kisileriGetir(E, gql); yeni.forEach(function (n) { durum.kisiler.forEach(function (k, j) { if (k.id === n.id) durum.kisiler[j] = n; }); }); } catch (e) {}
    durum.calisiyor = false; durum.uygulandi = true;
    var basarili = Object.keys(durum.sonuc).filter(function (x) { return durum.sonuc[x].ok; }).length;
    toast(basarili ? basarili + " kişiye uygulandı" : "Uygulanamadı");
    ciz(kap, gql);
  }

  async function urunAra(kap, gql) {
    var E = durum.E, el = kap.querySelector("#mwis-urunara"); E.urunAra = el ? el.value.trim() : "";
    if (!E.urunAra) return;
    try { var d = await gql(URUN_ARA, { q: "title:*" + E.urunAra.replace(/[*"]/g, "") + "*" }); E.urunler = d.products.nodes || []; } catch (e) { durum.hata = "Ürünler okunamadı: " + (e.message || e); }
    ciz(kap, gql);
  }

  async function taslak(kap, gql) {
    var E = durum.E, ids = Object.keys(E.varyant);
    if (durum.calisiyor || !ids.length || !durum.uygun || !durum.uygun.length) return;
    durum.calisiyor = true; ciz(kap, gql);
    var kim = await yapan(), g = oku(GECMIS) || [], pk = kodla(E.paket);
    durum.sonuc = durum.sonuc || {};
    for (var i = 0; i < durum.uygun.length; i++) {
      var k = durum.uygun[i], ok = false, m = "", link = "";
      try {
        var d = await gql(TASLAK, { input: { purchasingEntity: { customerId: k.id }, useCustomerDefaultAddress: true, lineItems: ids.map(function (v) { return { variantId: v, quantity: 1, appliedDiscount: { value: 100, valueType: "PERCENTAGE", title: "Deneme paketi " + pk } }; }), tags: ["gonderim", "paket:" + pk.toLowerCase()], note: "Wise deneme paketi " + pk + " · İşlemler ekranından hazırlandı (" + kim + ")" } });
        var r = d.draftOrderCreate, he = (r && r.userErrors) || [];
        if (he.length) m = "Hata: " + he.map(function (x) { return x.message; }).join(" | ");
        else { ok = true; m = "Taslak " + r.draftOrder.name + " hazırlandı (tamamlanmadı)"; link = "shopify:admin/draft_orders/" + sayi(r.draftOrder.id); }
      } catch (e) { m = "Hata: " + (e.message || e); }
      durum.sonuc[k.id] = { ok: ok, m: m, link: link };
      g.unshift({ t: Date.now(), kisi: k.displayName || k.email, islem: islemAdi(E), yapan: kim, sonuc: ok ? "Taslak hazır" : "Hata", ok: ok });
    }
    yaz(GECMIS, g.slice(0, 200));
    durum.calisiyor = false; durum.uygulandi = true;
    ciz(kap, gql);
  }

  function islemCiz(kap, gql) {
    if (!durum || !kap.__mwis) {
      durum = { E: parametreler() }; duzelt(durum.E);
      kap.__mwis = true;
      kap.addEventListener("change", function (e) {
        var tg = e.target;
        if (tg.hasAttribute && tg.hasAttribute("data-tutar")) { durum.E.tutarlar[tg.getAttribute("data-tutar")] = tg.value; ciz(kap, gql); return; }
        if (tg.hasAttribute && tg.hasAttribute("data-icno")) { durum.E.icsec[tg.getAttribute("data-icno")] = tg.value; ciz(kap, gql); return; }
        if (tg.hasAttribute && tg.hasAttribute("data-varyant")) { var vv = tg.getAttribute("data-varyant"); if (tg.checked) durum.E.varyant[vv] = 1; else delete durum.E.varyant[vv]; ciz(kap, gql); return; }
        if (!tg.id || tg.id.indexOf("mwis-") !== 0 || tg.id === "mwis-urunara") return;
        formOku(kap); durum.sonuc = null; durum.uygulandi = false;
        if (e.target.id === "mwis-ids" || e.target.id === "mwis-islem" || e.target.id === "mwis-prog") onizle(kap, gql); else ciz(kap, gql);
      });
      kap.addEventListener("click", function (e) {
        var ks = e.target.closest("[data-kisa]");
        if (ks) { var o = {}; try { o = JSON.parse(ks.getAttribute("data-kisa")); } catch (x) {} Object.keys(o).forEach(function (k) { durum.E[k] = o[k]; }); duzelt(durum.E); durum.sonuc = null; durum.uygulandi = false; ciz(kap, gql); try { window.scrollTo(0, 0); } catch (x) {} return; }
        var b = e.target.closest("[data-mwis]"); if (!b) return;
        var a = b.getAttribute("data-mwis");
        if (a === "onizle") { formOku(kap); onizle(kap, gql); }
        if (a === "uygula") uygula(kap, gql);
        if (a === "taslak") taslak(kap, gql);
        if (a === "ara") urunAra(kap, gql);
        if (a === "form") { durum.formAcik = true; ciz(kap, gql); return; }
        if (a === "formkapat") { durum.formAcik = false; ciz(kap, gql); return; }
        if (a === "vazgec") { durum.kisiler = null; durum.sonuc = null; durum.E.ids = []; ciz(kap, gql); }
      });
    } else {
      // Yenile: parametreleri koru, kişileri yeniden oku.
    }
    onizle(kap, gql);
  }

  function bagla() {
    if (!window.MWEK || window.MWEK.__islem) return !!(window.MWEK && window.MWEK.__islem);
    var asil = window.MWEK.ciz;
    window.MWEK.ciz = function (k, kap, gql) {
      if (k === "islem") { if (kap && !kap.__mwis) durum = null; return islemCiz(kap, gql); }
      return asil.apply(this, arguments);
    };
    window.MWEK.__islem = true;
    return true;
  }
  if (!bagla()) { var n = 0, t = setInterval(function () { if (bagla() || ++n > 100) clearInterval(t); }, 50); }
  window.MWISLEM = { kurallar: kurallar, kontroller: kontroller, etkin: etkin };
})();
