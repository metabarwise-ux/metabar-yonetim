/* Metabar Wise Yönetim — panel ortak katmanı (sitedeki yönetici paneli tasarımlarının uygulamadaki karşılığı).
   Veri: mağaza meta alanı uzman.yonetim (Akış 4 özeti). Sayfalar panel-<ad>.js içinde MWP.sayfalar[ad] = { baslik, ciz(kap, D, y) } olarak kaydolur.
   app.js içindeki yeni rotalar window.MWEK.ciz(ad, kap, gql) çağırır; bu dosya o çağrıyı MWP sayfalarına yönlendirir.
   Yazma işlemi yoktur: tüm işlemler y.islemAc ile İşlemler ekranına (önizleme + tek tık Uygula) gider. */
(function () {
  "use strict";
  var MWP = window.MWP = window.MWP || { sayfalar: {} };
  MWP.sayfalar = MWP.sayfalar || {};
  var GUN = 864e5, ROL_LS = "mwp-rol", onbellek = null, aktifler = [];

  var ROTA = { genel: "/", basvurular: "/basvurular", ugc: "/ugc", odemeler: "/odemeler", gonderimler: "/gonderimler", icerik: "/icerik", materyal: "/materyal",
    islem: "/islem", uzmanlar: "/uzmanlar", iys: "/iys", hakedis: "/hakedis", onay: "/onay", performans: "/performans", odeme: "/odeme", kodlar: "/kodlar", tekrar: "/tekrar", rapor: "/rapor", "kisi-cekmece": "/ortaklar", ortaklar: "/ortaklar" };
  var ROLLER = [["tum", "Tümü"], ["diyetisyen", "Diyetisyen"], ["influencer", "Influencer"], ["ugc", "UGC"], ["kurum", "Hekim / Kurum"]];

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var nf0 = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 }), nf2 = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  function tl(n) { return "₺" + nf0.format(Math.round(Number(n) || 0)); }
  function tl2(n) { return "₺" + nf2.format(Number(n) || 0); }
  function parse(t) { if (!t) return NaN; var s = String(t); return Date.parse(s.length <= 10 ? s + "T12:00:00" : s); }
  function tarih(t, yil) { var x = parse(t); if (isNaN(x)) return ""; var o = { day: "numeric", month: "short" }; if (yil) o.year = "numeric"; return new Date(x).toLocaleDateString("tr-TR", o); }
  function gunFark(t) { var x = parse(t); return isNaN(x) ? null : Math.max(0, Math.floor((Date.now() - x) / GUN)); }
  function kalanGun(t) { var x = parse(t); return isNaN(x) ? null : Math.ceil((x - Date.now()) / GUN); }
  function rolGrup(r) { r = String(r || "").toLowerCase(); if (r === "hekim" || r === "klinik" || r === "kurum") return "kurum"; if (r === "ugc") return "ugc"; if (r === "influencer") return "influencer"; return "diyetisyen"; }
  function rol() { try { var r = localStorage.getItem(ROL_LS) || "tum"; return ROLLER.some(function (x) { return x[0] === r; }) ? r : "tum"; } catch (e) { return "tum"; } }
  function musteri(id) { return "shopify:admin/customers/" + encodeURIComponent(String(id || "").replace(/\D/g, "")); }
  function toast(m) { try { if (window.shopify && shopify.toast) return shopify.toast.show(m); } catch (e) {} }
  function kopyala(t, m) {
    var ok = function () { toast(m || "Kopyalandı"); };
    try { if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t).then(ok, yedek); } catch (e) {}
    yedek();
    function yedek() { var a = document.createElement("textarea"); a.value = t; a.style.position = "fixed"; a.style.opacity = "0"; document.body.appendChild(a); a.select(); try { document.execCommand("copy"); } catch (e) {} a.remove(); ok(); }
  }
  function git(ad, sorgu) { if (sorgu && typeof sorgu === "object") { var q0 = new URLSearchParams(); Object.keys(sorgu).forEach(function (k) { if (sorgu[k] != null && sorgu[k] !== "") q0.set(k, sorgu[k]); }); sorgu = q0.toString(); } var p = ROTA[ad] || (ad && ad.charAt(0) === "/" ? ad : "/" + ad); location.hash = "#" + p + (sorgu ? "?" + sorgu : ""); try { window.scrollTo(0, 0); } catch (e) {} }
  function islemAc(p) {
    var q = new URLSearchParams();
    Object.keys(p || {}).forEach(function (k) { var v = p[k]; if (v == null || v === "") return; q.set(k === "is" ? "islem" : k, String(v)); });
    if (q.get("islem") === "ugc") q.set("islem", "ugcis");
    if (q.get("islem") === "ret") q.set("islem", "red");
    if (!q.get("kaynak")) q.set("kaynak", "Yönetim paneli");
    git("islem", q.toString());
  }
  function kisiAc(id) {
    if (typeof MWP.kisiAc === "function" && MWP.kisiAc !== kisiAc) return MWP.kisiAc(String(id));
    var a = document.createElement("a"); a.href = musteri(id); a.target = "_top"; document.body.appendChild(a); a.click(); a.remove();
  }
  function rozet(yol, n) { try { if (typeof window.MWProzet === "function") window.MWProzet(yol, n || null); } catch (e) {} }

  function ozetGetir(gql, zorla) {
    if (!zorla && onbellek && Date.now() - onbellek.t < 60000) return Promise.resolve(onbellek.D);
    if (!gql) return Promise.reject(new Error("Shopify bağlantısı yok"));
    return Promise.resolve(gql('query { shop { metafield(namespace: "uzman", key: "yonetim") { value } } }')).then(function (r) {
      var v = r && r.shop && r.shop.metafield && r.shop.metafield.value, D = {};
      try { D = JSON.parse(v || "{}"); if (typeof D === "string") D = JSON.parse(D); } catch (e) { D = {}; }
      D = D || {};
      onbellek = { t: Date.now(), D: D };
      MWP.D = D;
      rozetler(D);
      setTimeout(function () { try { if (typeof MWP.kisiTara === "function") MWP.kisiTara(); } catch (e) {} }, 0);
      return D;
    });
  }

  function rozetler(D) {
    var r = rol(), uy = function (g) { return r === "tum" || g === r; };
    rozet("/basvurular", (D.ba || []).filter(function (a) { return uy(rolGrup(a[3])); }).length);
    rozet("/ugc", uy("ugc") ? (D.uj || []).filter(function (u) { return u[3] === "talep" || u[3] === "teslim" || u[3] === "onaylandi"; }).length : 0);
    var pk = Array.isArray(D.gn) ? D.gn.map(function (g) { return g[3]; }) : (D.d || []).map(function (x) { return String(x[22] || "").split(":")[1]; });
    rozet("/gonderimler", pk.filter(function (d) { return d === "onay" || d === "kargo" || d === "gecikti" || d === "ihlal"; }).length);
    rozet("/materyal", uy("kurum") ? (D.mt || []).filter(function (m) { return m[5] === "yeni" || m[5] === "hazir"; }).length : 0);
    var od = {}; (D.d || []).forEach(function (x) { if (x[5] === "nakit" && (Number(x[13]) || 0) - (Number(x[23]) || 0) > 0 && uy(rolGrup(x[4]))) od[x[0]] = 1; });
    if (uy("ugc")) (D.uj || []).forEach(function (u) { if (u[3] === "onaylandi" && Number(u[5])) od[u[0]] = 1; });
    rozet("/odemeler", Object.keys(od).length);
  }

  var CSS = '<style id="mwp-ortak-css">' +
    '.mwp-rol{display:flex;gap:4px;background:var(--ink2);border-radius:999px;padding:4px;flex-wrap:wrap}.mwp-rol button{border:0;background:none;color:#fff;font-weight:700;font-size:13.5px;padding:7px 14px;border-radius:999px;cursor:pointer}.mwp-rol button:hover{background:rgba(255,255,255,.08)}.mwp-rol button[aria-pressed=true]{background:var(--hl);color:var(--ink)}' +
    '.mwp-host:empty{display:none}.mwp-host{min-width:0}.mwp-yuk{display:flex;align-items:center;justify-content:center;min-height:120px}' +
    '.mwp-chip{display:inline-flex;align-items:center;border-radius:999px;padding:2px 10px;font-size:12px;font-weight:700;white-space:nowrap;background:var(--s2);color:var(--brand-strong)}.mwp-chip.k{background:var(--bad-soft);color:var(--bad)}.mwp-chip.s{background:var(--hl-soft);color:var(--warn)}.mwp-chip.y{background:var(--ok-soft);color:var(--ok)}.mwp-chip.i{background:var(--ink);color:#fff}' +
    '.mwp-kabuk .mw-head>div:first-child>h1.mw-h1,.mwp-kabuk .mw-head>div:first-child>.mw-lead{display:none}.mwp-kabuk .mw-head{justify-content:flex-end}' +
    '@media(max-width:900px){.mwp-rol{order:3;width:100%;justify-content:center}}' +
    '</style>';
  function css() { if (!document.getElementById("mwp-ortak-css")) document.head.insertAdjacentHTML("beforeend", CSS); }

  var y = { esc: esc, tl: tl, tl2: tl2, tarih: tarih, gunFark: gunFark, kalanGun: kalanGun, rol: rol, rolGrup: rolGrup, islemAc: islemAc, kisiAc: kisiAc,
    musteri: musteri, toast: toast, kopyala: kopyala, git: git, rozet: rozet, yenile: function () { return yenile(true); } };
  Object.defineProperty(y, "gql", { enumerable: true, get: function () { return MWP.gql || null; } });
  MWP.y = y;
  MWP.veri = function () { return ozetGetir(MWP.gql); };

  function ciz(ad, kap, gql, zorla) {
    var s = MWP.sayfalar[ad]; if (!s || !kap) return false;
    css();
    if (gql) MWP.gql = gql;
    aktifler = aktifler.filter(function (x) { return x.kap !== kap && document.contains(x.kap); });
    aktifler.push({ ad: ad, kap: kap });
    if (ad !== "genel" && kap.classList) kap.classList.add("mwp-kabuk");
    if (!kap.childNodes.length || zorla) kap.innerHTML = '<div class="card mw-section mwp-yuk"><span class="mw-spin" role="status" aria-label="Yükleniyor"></span></div>';
    ozetGetir(MWP.gql, zorla).then(function (D) {
      try { s.ciz(kap, D, y); }
      catch (e) { kap.innerHTML = '<div class="mw-banner mw-banner-critical"><div class="mw-col" style="gap:4px"><b>Sayfa çizilemedi</b><p>' + esc(e && e.message || e) + '</p></div></div>'; if (window.console) console.error("MWP " + ad, e); }
    }, function (e) {
      kap.innerHTML = '<div class="mw-banner mw-banner-critical"><div class="mw-col" style="gap:4px"><b>Özet alınamadı</b><p>' + esc(e && e.message || e) + '</p></div></div>';
    });
    return true;
  }
  function yenile(zorla) {
    aktifler = aktifler.filter(function (x) { return document.contains(x.kap); });
    if (zorla) onbellek = null;
    aktifler.forEach(function (x) { ciz(x.ad, x.kap, MWP.gql, false); });
  }
  MWP.ciz = ciz;
  MWP.yenile = yenile;
  MWP.ozet = function () { return ozetGetir(MWP.gql); };

  /* Üst çubuktaki rol seçici (app.js içindeki boş kutuya çizilir). */
  MWP.rolCiz = function (el) {
    css();
    function c() {
      var r = rol();
      el.innerHTML = '<div class="mwp-rol" role="group" aria-label="Rol filtresi">' + ROLLER.map(function (x) { return '<button type="button" data-mwp-rol="' + x[0] + '" aria-pressed="' + (x[0] === r) + '">' + x[1] + "</button>"; }).join("") + "</div>";
    }
    c();
    el.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("[data-mwp-rol]"); if (!b) return;
      try { localStorage.setItem(ROL_LS, b.getAttribute("data-mwp-rol")); } catch (x) {}
      c();
      if (onbellek) rozetler(onbellek.D);
      yenile(false);
      try { document.dispatchEvent(new CustomEvent("mwp:rol", { detail: rol() })); } catch (x) {}
    });
  };

  /* app.js rotaları MWEK.ciz(ad, kap, gql, zorla) çağırır: MWP sayfası ise buraya, değilse önceki işleyiciye. */
  function bagla() {
    var M = window.MWEK = window.MWEK || {};
    if (M.__mwp) return;
    var once = M.ciz;
    M.ciz = function (ad, kap, gql, zorla) {
      if (ad === "ortaklar") ad = "kisi-cekmece";
      if (MWP.sayfalar[ad]) return ciz(ad, kap, gql, !!zorla);
      return once ? once.apply(this, arguments) : undefined;
    };
    M.__mwp = true;
  }
  bagla();
  // ek.js / islem.js sonra yüklenirse yeniden sar
  document.addEventListener("DOMContentLoaded", bagla);
  setTimeout(bagla, 0);

  /* Rozetleri ilk açılışta doldur (uygulama gql'i hazır olunca). */
  var deneme = 0;
  (function ilk() {
    if (MWP.gql) return;
    if (window.shopify && typeof fetch === "function" && deneme === 0) {
      deneme++;
      MWP.gql = function (q, v) { return fetch("shopify:admin/api/graphql.json", { method: "POST", body: JSON.stringify({ query: q, variables: v || {} }) }).then(function (r) { return r.json(); }).then(function (j) { if (j.errors && j.errors.length) throw new Error(j.errors.map(function (e) { return e.message; }).join(" | ")); return j.data; }); };
      setTimeout(function () { ozetGetir(MWP.gql).catch(function () {}); }, 800);
    }
  })();
})();
