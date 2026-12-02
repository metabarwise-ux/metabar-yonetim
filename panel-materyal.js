/* Metabar Wise Yönetim — Materyal talepleri (tasarım: Gonderim.dc.html "Materyal" bölümü).
   Veri (Akış 4 özeti v3.3, uzman.yonetim):
     mt: [musteriId, ad, kurumKodu, materyal("kart, brosur"), adet, durum(yeni|hazir|kargo|teslim), tarih, not, talepNo]
     d:  ortak satırları — [4] rol, [20] kurum kodu (talep edenin tipi için)
   Kaynak etiket: materyal:<NO>:<durum>:<tarih>[:<tür+tür>[:<adet>]].
   Yazma yok: durum seçimi ve "E-postadaki talebi kaydet", y.islemAc ile İşlemler ekranına gider.
   Sözleşme: MWP.sayfalar.materyal = { baslik, ciz(kap, D, y) } — /home/claude/asama/app/SOZLESME.md */
(function () {
  "use strict";
  var GUN = 864e5;

  function escY(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function gunFarkY(t) { var x = Date.parse(t); return isNaN(x) ? null : Math.max(0, Math.floor((Date.now() - x) / GUN)); }
  function kisaTarih(t) { var x = Date.parse(t); return isNaN(x) ? "" : new Date(x).toLocaleDateString("tr-TR", { day: "numeric", month: "short" }); }

  var MAT = { kart: "Basılı hasta kartı", hastakarti: "Basılı hasta kartı", brosur: "Broşür", "broşür": "Broşür", numune: "Numune ürün", afis: "Afiş", poster: "Afiş", stant: "Masaüstü stant", katalog: "Katalog", qr: "QR kartı" };
  function matAd(s, kucuk) {
    var p = String(s || "").split(/\s*[,+]\s*/).filter(Boolean).map(function (k) { var l = k.toLocaleLowerCase("tr-TR"), m = MAT[l] || k; return kucuk ? m.toLocaleLowerCase("tr-TR") : m.charAt(0).toLocaleUpperCase("tr-TR") + m.slice(1); });
    return p.length ? p.join(" + ") : (kucuk ? "materyal" : "Materyal");
  }
  var ADIM = [["yeni", "Alındı"], ["hazir", "Hazırlanıyor"], ["kargo", "Gönderildi"], ["teslim", "Teslim edildi"]];
  var SIRA = { yeni: 0, hazir: 1, kargo: 2, teslim: 3 };
  var DURUM_AD = { yeni: "Alındı", hazir: "Hazırlanıyor", kargo: "Gönderildi", teslim: "Teslim edildi" };

  function veriKur(D) {
    var DR = {};
    (D.d || []).forEach(function (r) { DR[String(r[0])] = r; });
    function kimlik(x) {
      var r = DR[x.id], rol = r ? String(r[4] || "").toLowerCase() : "", kk = x.kurum || (r ? r[20] : "") || "";
      if (rol === "klinik" || rol === "kurum") return { tip: "kurum", grup: kk || x.ad };
      if (kk) return { tip: "kurum hekimi", grup: kk };
      return { tip: rol === "hekim" || !rol ? "bağımsız hekim" : rol, grup: "" };
    }
    var L = (D.mt || []).map(function (r) {
      var x = { id: String(r[0] || ""), ad: r[1] || "", kurum: String(r[2] || ""), mat: r[3] || "", adet: Number(r[4]) || 0, durum: String(r[5] || "yeni").toLowerCase(), t: r[6] || "", not: r[7] || "", no: String(r[8] || "") };
      if (!(x.durum in SIRA)) x.durum = "yeni";
      x.kim = kimlik(x); x.gun = gunFarkY(x.t);
      x.ozet = x.adet ? x.adet + " adet " + matAd(x.mat, true) : matAd(x.mat);
      return x;
    }).filter(function (x) { return x.id; });
    L.sort(function (a, b) { return SIRA[a.durum] - SIRA[b.durum] || (b.gun || 0) - (a.gun || 0); });
    return L;
  }

  var CSS = '<style id="mwp-materyal-css">' +
    '.mwp-mt-h{display:flex;flex-wrap:wrap;gap:12px 16px;align-items:flex-start;justify-content:space-between;padding:20px 24px 16px}' +
    '.mwp-mt-h > div{flex:1 1 300px}.mwp-mt-h p{margin:4px 0 0}' +
    '.mwp-mt-r{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr) auto;gap:6px 20px;align-items:center;padding:15px 24px;border-top:1px solid var(--line)}' +
    '.mwp-mt-r.is-bitti{opacity:.6}' +
    '.mwp-mt-m b{display:block;font-size:14.5px}' +
    '.mwp-mt-ad{border:0;background:none;padding:0;font:inherit;font-weight:700;color:inherit;cursor:pointer;text-align:left;text-decoration:underline;text-decoration-color:var(--line);text-underline-offset:3px}' +
    '.mwp-mt-ad:hover{color:var(--brand-strong)}' +
    '.mwp-mt-m span,.mwp-mt-y{display:block;font-size:13px;color:var(--muted)}' +
    '.mwp-mt-y em{font-style:normal;font-weight:700;color:var(--bad)}' +
    '.mwp-mt-d{display:flex;flex-direction:column;align-items:flex-end;gap:4px}' +
    '.mwp-mt-d .mw-input{min-width:170px;background:var(--s2)}' +
    '.mwp-mt-d small{font-size:12px;color:var(--brand-strong)}' +
    '.mwp-mt-n{padding:12px 24px;border-top:1px solid var(--line);font-size:12.5px}' +
    '.mwp-mt-bos{padding:28px 24px;text-align:center;color:var(--muted);border-top:1px solid var(--line)}' +
    '@media (max-width:640px){.mwp-mt-h,.mwp-mt-r,.mwp-mt-n{padding-left:16px;padding-right:16px}.mwp-mt-r{grid-template-columns:1fr}.mwp-mt-d{align-items:stretch}.mwp-mt-d .mw-input{width:100%}}' +
    '</style>';

  function ciz(kap, D, y) {
    y = y || {};
    D = D || {};
    var esc = y.esc || escY;
    if (!document.getElementById("mwp-materyal-css")) document.head.insertAdjacentHTML("beforeend", CSS);
    var MT = veriKur(D);

    function gorunur() { var r = "tum"; try { r = y.rol ? y.rol() : "tum"; } catch (e) {} return r === "tum" || r === "kurum"; }

    function satir(x) {
      var yer = [x.kim.grup && x.kim.tip !== "kurum" ? x.kim.grup : "", x.not].filter(Boolean).join(" · ");
      var zaman = x.t ? "Talep " + esc(kisaTarih(x.t)) + (x.durum !== "teslim" && x.gun != null ? " · " + (x.gun >= 7 ? "<em>" + x.gun + " gün</em>" : (x.gun === 0 ? "bugün" : x.gun + " gün")) : "") : "";
      return '<div class="mwp-mt-r' + (x.durum === "teslim" ? " is-bitti" : "") + '">' +
        '<div class="mwp-mt-m"><b><button type="button" class="mwp-mt-ad" data-mtx-kisi="' + esc(x.id) + '">' + esc(x.ad) + "</button> · " + esc(x.kim.tip) + "</b><span>" + esc(x.ozet) + (x.no ? " · #" + esc(x.no) : "") + "</span></div>" +
        '<div class="mwp-mt-y">' + esc(yer) + (yer && zaman ? "<br>" : "") + zaman + "</div>" +
        '<div class="mwp-mt-d"><label class="mw-input mw-select"><span class="sr">' + esc(x.ad) + ' talep durumu</span><select data-mtx-durum data-id="' + esc(x.id) + '" data-no="' + esc(x.no) + '" data-cur="' + x.durum + '">' +
        ADIM.map(function (a) { return '<option value="' + a[0] + '"' + (a[0] === x.durum ? " selected" : "") + ">" + a[1] + "</option>"; }).join("") + "</select></label><small hidden></small></div></div>";
    }

    var h = '<section class="card mw-section mw-p0" aria-label="Materyal talepleri"><div class="mwp-mt-h"><div><h2 class="mw-h2 disp">Materyal talepleri</h2><p class="muted">Basılı hasta kartı, broşür ve numune istekleri. Durum değişince talep eden kendi panelinde görür.</p></div>' +
      '<button type="button" class="btn" data-mtx-yeni>E-postadaki talebi kaydet</button></div>';
    if (!gorunur()) {
      h += '<div class="mwp-mt-bos">Materyal talepleri Hekim / Kurum rolüne aittir. Görmek için rol filtresinden “Tümü” ya da “Hekim / Kurum” seçin.</div>';
    } else if (!MT.length) {
      h += '<div class="mwp-mt-bos"><b>Kayıtlı materyal talebi yok.</b><br>Talepler şu an e-postayla geliyor. “E-postadaki talebi kaydet” ile İşlemler ekranında talep numarası açtığınızda burada Alındı → Hazırlanıyor → Gönderildi → Teslim edildi adımlarıyla izlenir.</div>';
    } else {
      h += MT.map(satir).join("");
      h += '<div class="mwp-mt-n muted">Durumu değiştirdiğinizde İşlemler ekranı açılır; önizleyip uyguladığınızda talep güncellenir ve özet en geç bir saat içinde yenilenir.' + (D.kes ? " Özet boyut sınırı nedeniyle liste kısaltıldı." : "") + "</div>";
    }
    h += "</section>";
    kap.innerHTML = h;

    kap.__mwpMtY = y;
    if (!kap.__mwpMtBagli) {
      kap.__mwpMtBagli = true;
      kap.addEventListener("click", function (e) {
        var t = e.target; if (!t.closest) return;
        var yy = kap.__mwpMtY || {};
        if (t.closest("[data-mtx-yeni]")) { if (yy.islemAc) yy.islemAc({ is: "materyal", durum: "yeni", kaynak: "Materyal talepleri" }); return; }
        var ks = t.closest("[data-mtx-kisi]");
        if (ks) { var id = ks.getAttribute("data-mtx-kisi"); if (yy.kisiAc) yy.kisiAc(id); else if (yy.musteri) window.open(yy.musteri(id), "_top"); }
      });
      kap.addEventListener("change", function (e) {
        var s = e.target; if (!s || !s.matches || !s.matches("[data-mtx-durum]")) return;
        var yeni = s.value, cur = s.getAttribute("data-cur");
        if (yeni === cur) return;
        var yy = kap.__mwpMtY || {};
        s.value = cur;
        var n = s.closest(".mwp-mt-d").querySelector("small");
        if (n) { n.textContent = "“" + DURUM_AD[yeni] + "” İşlemler’de açıldı; orada uygulayın."; n.hidden = false; setTimeout(function () { n.hidden = true; }, 6000); }
        if (yy.islemAc) yy.islemAc({ is: "materyal", id: s.getAttribute("data-id"), no: s.getAttribute("data-no"), durum: yeni, kaynak: "Materyal talepleri" });
      });
    }
  }

  /* Genel bakıştaki Yapılacaklar için iş üretici: MWP.isUret.materyal(D) → [{k,tur,g,rol,ad,alt,gun,sayfa,id,acil,no,sonraki}] */
  function isUret(D) {
    var L = [];
    veriKur(D || {}).forEach(function (x) {
      var alt = x.durum === "yeni" ? "Yeni talep · hazırlanacak" : x.durum === "hazir" ? "Hazırlanıyor · kargoya verilecek" : x.durum === "kargo" && x.gun != null && x.gun >= 7 ? "Kargoda " + x.gun + " gündür · teslimi kontrol edin" : "";
      if (!alt) return;
      var sonraki = { yeni: "hazir", hazir: "kargo", kargo: "teslim" }[x.durum];
      L.push({ k: "mt-" + x.id + "-" + (x.no || x.t) + "-" + x.durum, tur: "Materyal", g: "kurum", rol: x.kim.tip.charAt(0).toLocaleUpperCase("tr-TR") + x.kim.tip.slice(1), ad: x.ad + " · " + x.ozet, alt: alt + (x.no ? " · #" + x.no : ""), gun: x.gun, sayfa: "materyal", id: x.id, no: x.no, sonraki: sonraki, acil: x.durum === "yeni" && x.gun != null && x.gun >= 3 });
    });
    return L;
  }

  window.MWP = window.MWP || { sayfalar: {} };
  window.MWP.sayfalar = window.MWP.sayfalar || {};
  window.MWP.sayfalar.materyal = {
    baslik: "Materyal talepleri",
    aciklama: "Basılı hasta kartı, broşür ve numune istekleri; Alındı → Hazırlanıyor → Gönderildi → Teslim edildi.",
    ciz: ciz
  };
  window.MWP.isUret = window.MWP.isUret || {};
  window.MWP.isUret.materyal = isUret;
})();
