/* Metabar Wise Yönetim — İçerik kütüphanesi (tasarım: Icerik.dc.html).
   Onaylanan her influencer içeriği ve UGC işi, kullanım hakkıyla birlikte.
   Veri (Akış 4 özeti v3.3, uzman.yonetim):
     ic: [musteriId, ad, rol, platform, url(""), tarih, durum(onay|revize|red), lisansBitis("")]
     uj: [musteriId, ad, isKodu, asama, tarih, ucretTL, lisansBitis, not] → asama onaylandi/odendi olanlar kütüphaneye girer
   Bağlantılar özette yok (yalnız e-postada); varsa Aç / kopyala gösterilir. Kaynağı olmayan veri uydurulmaz.
   Yazma yok: Onayla / Reddet / Süre gir, y.islemAc ile İşlemler ekranına gider.
   Sözleşme: MWP.sayfalar.icerik = { baslik, ciz(kap, D, y) } — /home/claude/asama/app/SOZLESME.md */
(function () {
  "use strict";
  var GUN = 864e5;

  function escY(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function kalanGun(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || "")); if (!m) return null;
    var son = new Date(+m[1], +m[2] - 1, +m[3]), bu = new Date(); bu.setHours(0, 0, 0, 0);
    return Math.round((son - bu) / GUN);
  }
  function gunFarkY(t) { var x = Date.parse(t); return isNaN(x) ? null : Math.max(0, Math.floor((Date.now() - x) / GUN)); }
  function kisaTarih(t, yil) { var x = Date.parse(t); if (isNaN(x)) return ""; var o = { day: "numeric", month: "short" }; if (yil) o.year = "numeric"; return new Date(x).toLocaleDateString("tr-TR", o); }
  function rolGrup(r) { r = String(r || "").toLowerCase(); if (r === "hekim" || r === "klinik" || r === "kurum") return "kurum"; if (r === "ugc") return "ugc"; if (r === "influencer") return "influencer"; return "diyetisyen"; }
  function hash(s) { var h = 0; s = String(s || ""); for (var i = 0; i < s.length; i++) { h = (h * 31 + s.charCodeAt(i)) | 0; } return (h >>> 0).toString(36); }

  var PLAT = { instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube", diger: "Diğer platform" };
  var DURUM_AD = { onay: "Onaylandı", revize: "Revize istendi", red: "Reddedildi" };
  function turAd(x) {
    if (x.ugc) return "UGC içerik" + (x.kod ? " · " + x.kod : "");
    if (PLAT[x.tur]) return PLAT[x.tur];
    var u = String(x.url || "").toLowerCase();
    if (u.indexOf("tiktok.com") > -1) return "TikTok";
    if (u.indexOf("youtube.com") > -1 || u.indexOf("youtu.be") > -1) return "YouTube";
    if (u.indexOf("instagram.com") > -1) return "Instagram";
    return x.tur ? x.tur.charAt(0).toLocaleUpperCase("tr-TR") + x.tur.slice(1) : "İçerik";
  }
  function etiket(x) { return x.ugc ? "UGC teslimi" : (PLAT[x.tur] || turAd(x)); }
  function baslik(x) { return (x.ugc ? "UGC işi " + (x.kod || "") : (PLAT[x.tur] || turAd(x)) + " içeriği").trim(); }

  function sure(k) { return k > 60 ? Math.round(k / 30) + " ay" : (k === 0 ? "son gün" : k + " gün kaldı"); }
  function kullanim(x) {
    if (x.durum === "revize") return { txt: "Revize istendi", cls: "pill-warning" };
    if (x.durum === "red") return { txt: "Reddedildi", cls: "pill-critical" };
    if (x.lis) {
      var k = kalanGun(x.lis), on = x.ugc ? "Reklam" : "Reklam izni";
      if (k == null) return { txt: on + " · " + x.lis, cls: "pill-success", reklam: true };
      if (k < 0) return { txt: "Kullanım hakkı doldu · " + kisaTarih(x.lis, true), cls: "pill-critical", doldu: true };
      if (k <= 30) return { txt: on + " · " + sure(k), cls: "pill-critical", reklam: true, doluyor: true, kalan: k };
      return { txt: on + " · " + sure(k), cls: "pill-success", reklam: true, kalan: k };
    }
    if (x.ugc) return { txt: "Kullanım süresi girilmemiş", cls: "pill-info" };
    return { txt: "Organik · paylaşım", cls: "pill-info" };
  }

  function veriKur(D) {
    var L = (D.ic || []).map(function (r) {
      var rol = String(r[2] || "").toLowerCase();
      return { id: String(r[0] || ""), ad: r[1] || "", rol: rol, g: rolGrup(rol), ugc: rol === "ugc", tur: String(r[3] || "").toLowerCase(), url: /^https?:\/\//i.test(String(r[4] || "")) ? String(r[4]) : "", t: r[5] || "", durum: String(r[6] || "onay").toLowerCase(), lis: r[7] || "", kod: "" };
    }).filter(function (x) { return x.id; });
    (D.uj || []).forEach(function (r) {
      var a = String(r[3] || "").toLowerCase();
      if (a !== "onaylandi" && a !== "odendi") return;
      L.push({ id: String(r[0] || ""), ad: r[1] || "", rol: "ugc", g: "ugc", ugc: true, tur: "ugc", url: "", t: r[4] || "", durum: "onay", lis: r[6] || "", kod: String(r[2] || "") });
    });
    L.forEach(function (x) { x.k = "ic-" + x.id + "-" + hash(x.kod || x.url || (x.tur + x.t)); x.ku = kullanim(x); });
    L.sort(function (a, b) { return (Date.parse(b.t) || 0) - (Date.parse(a.t) || 0); });
    return L;
  }

  function tipUyar(x, t) {
    return t === "tum" || (t === "ugc" && x.ugc) || (t === "inf" && !x.ugc) || (t === "reklam" && x.ku.reklam) ||
      (t === "doluyor" && (x.ku.doluyor || x.ku.doldu)) || (t === "revize" && x.durum === "revize") || (t === "red" && x.durum === "red");
  }

  var CSS = '<style id="mwp-icerik-css">' +
    '.mwp-ic-ust{display:flex;flex-wrap:wrap;gap:12px 16px;align-items:center;justify-content:space-between;margin:0 0 20px}' +
    '.mwp-ic-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center}' +
    '.mwp-ic-f{border:1px solid var(--line);background:#fff;border-radius:999px;padding:5px 12px;font-weight:700;font-size:12.5px;color:var(--brand-strong);cursor:pointer;white-space:nowrap}' +
    '.mwp-ic-f[aria-pressed="true"]{background:var(--ink);border-color:var(--ink);color:#fff}' +
    '.mwp-ic-f.y:not([aria-pressed="true"]){border-color:#b7dfc9;color:var(--ok)}' +
    '.mwp-ic-f.k:not([aria-pressed="true"]){border-color:#efc0bb;color:var(--bad)}' +
    '.mwp-ic-f.s:not([aria-pressed="true"]){border-color:#f0d9a3;color:var(--warn)}' +
    '.mwp-ic-ay{width:1px;height:24px;background:var(--line);margin:0 4px}' +
    '.mwp-ic-sel{min-width:220px}' +
    '.mwp-ic-sel .muted{white-space:nowrap;font-size:13px}' +
    '.mwp-ic-gr{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:16px}' +
    '.mwp-ic-c{overflow:hidden;display:flex;flex-direction:column;min-width:0}' +
    '.mwp-ic-c.is-dol{border-color:#efc0bb}' +
    '.mwp-ic-pv{position:relative;aspect-ratio:4/5;background:var(--brand-soft);display:grid;place-items:center}' +
    '.mwp-ic-pv svg{width:40px;height:40px;color:var(--brand-strong)}' +
    '.mwp-ic-lb{position:absolute;left:10px;top:10px;background:#fff;color:var(--brand-strong);border-radius:8px;padding:2px 9px;font-size:12px;font-weight:700;max-width:calc(100% - 76px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.mwp-ic-b{position:absolute;right:10px;top:10px;background:var(--ink);color:#fff;border-radius:8px;padding:2px 8px;font-size:11.5px;font-weight:800;letter-spacing:.03em}' +
    '.mwp-ic-bd{padding:14px 15px 15px;display:flex;flex-direction:column;gap:6px;flex:1}' +
    '.mwp-ic-bd b{font-size:14.5px;line-height:1.35;overflow-wrap:anywhere}' +
    '.mwp-ic-m{font-size:12.5px;color:var(--muted)}' +
    '.mwp-ic-ad{border:0;background:none;padding:0;font:inherit;color:inherit;cursor:pointer;text-decoration:underline;text-decoration-color:var(--line);text-underline-offset:3px}' +
    '.mwp-ic-ad:hover{color:var(--brand-strong)}' +
    '.mwp-ic-bd .pill{align-self:flex-start}' +
    '.mwp-ic-a{display:flex;flex-wrap:wrap;gap:6px;margin-top:auto;padding-top:8px}' +
    '.mwp-ic-a .btn{padding:6px 12px;font-size:12.5px}' +
    '.mwp-ic-a .mwp-ic-ac{text-decoration:underline;text-underline-offset:3px}' +
    '.mwp-ic-n{margin:18px 0 0;font-size:12.5px}' +
    '.mwp-ic-bos{padding:32px 20px;text-align:center;color:var(--muted)}' +
    '@media (max-width:640px){.mwp-ic-gr{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.mwp-ic-bd{padding:10px}.mwp-ic-pv svg{width:30px;height:30px}.mwp-ic-sel{width:100%}.mwp-ic-ay{display:none}.mwp-ic-a .btn{flex:1 1 auto}}' +
    '</style>';
  var OYNAT = '<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false"><circle cx="24" cy="24" r="21" fill="none" stroke="currentColor" stroke-width="3"/><path d="M20 15.5v17l13-8.5z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/></svg>';

  function ciz(kap, D, y) {
    y = y || {};
    D = D || {};
    var esc = y.esc || escY;
    var gunFark = y.gunFark || gunFarkY;
    var tarih = function (t) { return kisaTarih(t); };
    if (!document.getElementById("mwp-icerik-css")) document.head.insertAdjacentHTML("beforeend", CSS);

    var IC = veriKur(D);
    var S = kap.__mwpIc || (kap.__mwpIc = { tip: "tum", tur: "" });

    function aktifRol() { try { return y.rol ? y.rol() : "tum"; } catch (e) { return "tum"; } }

    function aksiyon(x) {
      var h = "";
      if (x.url) h += '<a class="btn mwp-ic-ac" href="' + esc(x.url) + '" target="_blank" rel="noopener">Aç</a><button type="button" class="btn" data-icx-kopya="' + esc(x.url) + '">Bağlantıyı kopyala</button>';
      if (!x.ugc && x.durum === "revize") {
        h += '<button type="button" class="btn btn-primary" data-icx-is="icerik" data-id="' + esc(x.id) + '" data-platform="' + esc(x.tur) + '" data-durum="onay">Onayla</button>' +
          '<button type="button" class="btn" data-icx-is="icerik" data-id="' + esc(x.id) + '" data-platform="' + esc(x.tur) + '" data-durum="red">Reddet</button>';
      } else if (x.ugc && (x.ku.doluyor || x.ku.doldu || !x.lis)) {
        h += '<button type="button" class="btn" data-icx-is="ugchak" data-id="' + esc(x.id) + '" data-kod="' + esc(x.kod) + '">' + (x.lis ? "Süreyi uzat" : "Süre gir") + "</button>";
      }
      if (!x.url) h += '<span class="mwp-ic-m" style="align-self:center">Bağlantı e-postada</span>';
      return h;
    }

    function kart(x) {
      var alt = [x.ad ? '<button type="button" class="mwp-ic-ad" data-icx-kisi="' + esc(x.id) + '">' + esc(x.ad) + "</button>" : "", esc(tarih(x.t)) || esc(DURUM_AD[x.durum] || "")].filter(Boolean).join(" · ");
      return '<article class="card mwp-ic-c' + ((x.ku.doluyor || x.ku.doldu) ? " is-dol" : "") + '">' +
        '<div class="mwp-ic-pv"><span class="mwp-ic-lb">' + esc(etiket(x)) + '</span><span class="mwp-ic-b">' + (x.ugc ? "UGC" : "INF") + "</span>" + OYNAT + "</div>" +
        '<div class="mwp-ic-bd"><b>' + esc(baslik(x)) + '</b><span class="mwp-ic-m">' + alt + '</span><span class="pill ' + x.ku.cls + '">' + esc(x.ku.txt) + "</span>" +
        '<div class="mwp-ic-a">' + aksiyon(x) + "</div></div></article>";
    }

    function boya() {
      var r = aktifRol();
      var L = r === "tum" ? IC : IC.filter(function (x) { return x.g === r; });
      var say = { tum: L.length, ugc: 0, inf: 0, reklam: 0, doluyor: 0, revize: 0, red: 0 };
      L.forEach(function (x) { ["ugc", "inf", "reklam", "doluyor", "revize", "red"].forEach(function (t) { if (tipUyar(x, t)) say[t]++; }); });
      var turler = {};
      L.forEach(function (x) { turler[etiket(x)] = 1; });
      if (S.tur && !turler[S.tur]) S.tur = "";
      var G = L.filter(function (x) { return tipUyar(x, S.tip) && (!S.tur || etiket(x) === S.tur); });
      G = G.slice().sort(function (a, b) {
        var pa = a.ku.doluyor || a.ku.doldu ? 2 : a.durum === "revize" ? 1 : 0, pb = b.ku.doluyor || b.ku.doldu ? 2 : b.durum === "revize" ? 1 : 0;
        return pb - pa || (Date.parse(b.t) || 0) - (Date.parse(a.t) || 0);
      });

      if (!IC.length) {
        kap.innerHTML = '<div class="card mwp-ic-bos"><b>Kütüphane henüz boş.</b><br>Onaylanan influencer ve UGC içerikleri, özet bir sonraki yenilemede kullanım süresiyle burada listelenir.</div>';
        return;
      }
      function ch(k, ad, cls) { return (say[k] || S.tip === k || k === "tum") ? '<button type="button" class="mwp-ic-f' + (cls ? " " + cls : "") + '" data-icx-tip="' + k + '" aria-pressed="' + (S.tip === k) + '">' + ad + " " + say[k] + "</button>" : ""; }
      var sel = '<label class="mw-input mw-select mwp-ic-sel"><span class="muted">Platform</span><select data-icx-tur aria-label="Platform"><option value="">Tüm platformlar</option>' +
        Object.keys(turler).sort().map(function (t) { return "<option" + (S.tur === t ? " selected" : "") + ">" + esc(t) + "</option>"; }).join("") + "</select></label>";
      var h = '<div class="mwp-ic-ust"><div class="mwp-ic-bar" role="group" aria-label="İçerik filtreleri">' + ch("tum", "Tümü") + ch("ugc", "UGC") + ch("inf", "Influencer") +
        '<span class="mwp-ic-ay" aria-hidden="true"></span>' + ch("reklam", "Reklamda kullanılabilir", "y") + ch("doluyor", "Süresi doluyor", "k") + ch("revize", "Revize istendi", "s") + ch("red", "Reddedilen", "k") + "</div>" + sel + "</div>";
      h += G.length ? '<div class="mwp-ic-gr">' + G.map(kart).join("") + "</div>" : '<div class="card mwp-ic-bos">Bu filtrede içerik yok.</div>';
      h += '<p class="mwp-ic-n muted">Influencer içerikleri ortağın kendi hesabında yayımlanır; reklamda kullanmak için ayrıca izin gerekir. UGC içerikleri sözleşmedeki süre ve mecralarla kullanılabilir. İçerik bağlantıları onaya gönderildiği e-postadadır; onay, ret ve süre işlemleri İşlemler ekranında önizlenip uygulanır.' + (D.kes ? " Özet boyut sınırı nedeniyle liste kısaltıldı." : "") + "</p>";
      kap.innerHTML = h;
    }

    function kopyala(t, btn) {
      function ok() { btn.textContent = "Kopyalandı"; setTimeout(function () { btn.textContent = "Bağlantıyı kopyala"; }, 1600); }
      if (y.kopyala) { try { y.kopyala(t); ok(); return; } catch (e) {} }
      try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).then(ok, ok); return; } } catch (e) {}
      ok();
    }

    if (!kap.__mwpIcBagli) {
      kap.__mwpIcBagli = true;
      kap.addEventListener("click", function (e) {
        var t = e.target; if (!t.closest) return;
        var tip = t.closest("[data-icx-tip]"); if (tip) { S.tip = tip.getAttribute("data-icx-tip"); kap.__mwpIcBoya(); return; }
        var kp = t.closest("[data-icx-kopya]"); if (kp) { kopyala(kp.getAttribute("data-icx-kopya"), kp); return; }
        var ks = t.closest("[data-icx-kisi]");
        if (ks) { var id = ks.getAttribute("data-icx-kisi"); var yy = kap.__mwpIcY || {}; if (yy.kisiAc) yy.kisiAc(id); else if (yy.musteri) window.open(yy.musteri(id), "_top"); return; }
        var is = t.closest("[data-icx-is]");
        if (is) {
          var y2 = kap.__mwpIcY || {}, p = { is: is.getAttribute("data-icx-is"), id: is.getAttribute("data-id") };
          ["platform", "durum", "kod"].forEach(function (k) { var v = is.getAttribute("data-" + k); if (v) p[k] = v; });
          p.kaynak = "İçerik kütüphanesi";
          if (y2.islemAc) y2.islemAc(p);
        }
      });
      kap.addEventListener("change", function (e) {
        var t = e.target; if (t && t.matches && t.matches("[data-icx-tur]")) { S.tur = t.value; kap.__mwpIcBoya(); }
      });
    }
    kap.__mwpIcY = y;
    kap.__mwpIcBoya = boya;
    boya();
  }

  /* Genel bakıştaki Yapılacaklar listesi için iş üretici (A ajanı isterse kullanır): MWP.isUret.icerik(D) → [{k,tur,g,rol,ad,alt,gun,sayfa,id,acil}] */
  function isUret(D) {
    var L = [];
    veriKur(D || {}).forEach(function (x) {
      var rol = x.ugc ? "UGC" : "Influencer", g = gunFarkY(x.t);
      if (!x.ugc && x.durum === "revize" && g != null && g >= 5) L.push({ k: x.k + "-rev", tur: "İçerik", g: x.g, rol: rol, ad: (x.ad || "İsimsiz") + " · " + turAd(x), alt: "Revize istendi · " + g + " gündür yeni bağlantı gelmedi, hatırlatın", gun: g, sayfa: "icerik", id: x.id, acil: g >= 10 });
      else if (x.durum === "onay" && x.ku.kalan != null && x.ku.kalan <= 14) L.push({ k: x.k + "-lis-" + x.lis, tur: "İçerik", g: x.g, rol: rol, ad: (x.ad || "İsimsiz") + " · " + turAd(x), alt: "Kullanım hakkı " + (x.ku.kalan === 0 ? "bugün" : x.ku.kalan + " gün içinde") + " bitiyor · reklamdaysa durdurun ya da uzatın", gun: null, sayfa: "icerik", id: x.id, acil: x.ku.kalan <= 7 });
    });
    return L;
  }

  window.MWP = window.MWP || { sayfalar: {} };
  window.MWP.sayfalar = window.MWP.sayfalar || {};
  window.MWP.sayfalar.icerik = {
    baslik: "İçerik kütüphanesi",
    aciklama: "Onaylanan her influencer ve UGC içeriği, kullanım hakkıyla birlikte. Reklama içerik seçerken buradan başlayın.",
    ciz: ciz
  };
  window.MWP.isUret = window.MWP.isUret || {};
  window.MWP.isUret.icerik = isUret;
})();
