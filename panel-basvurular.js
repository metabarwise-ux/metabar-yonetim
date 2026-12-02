/* Metabar Wise Yönetim — Başvurular (tasarım: Basvuru.dc.html). Liste + ayrıntı; onay ve ret İşlemler ekranında önizlenip uygulanır.
   Veri: saatlik özet (D.ba). Anlık liste için eski "Onay bekleyenler" ekranı (#/onay) korunur. */
(function () {
  "use strict";
  var MWP = window.MWP = window.MWP || { sayfalar: {} };
  MWP.sayfalar = MWP.sayfalar || {};
  var secili = null;
  var PROG_AD = { diyetisyen: "Diyetisyen", influencer: "Influencer", ugc: "UGC", hekim: "Hekim", kurum: "Kurum", klinik: "Kurum" };
  var PROG_UZUN = { diyetisyen: "Wise Diyetisyenler Kulübü", influencer: "Influencer", ugc: "UGC içerik üreticisi", hekim: "Hekim / Kurum", kurum: "Hekim / Kurum", klinik: "Hekim / Kurum" };
  var NED = [["eksik", "Bilgiler eksik", "Başvurunuzda değerlendirmemiz için gereken bazı bilgiler eksik. Eksikleri tamamlayıp tekrar başvurabilirsiniz."], ["uygun", "Programa uygun değil", "Şu an başvurunuz programımızın koşullarına uymuyor."], ["ornek", "Örnek çalışma yetersiz", "Paylaştığınız örnekler aradığımız içerik tarzına şu an uymuyor. Yeni çalışmalarınızla ileride tekrar başvurabilirsiniz."], ["saglik", "Sağlık meslek mensubu (influencer / UGC)", "Sağlık meslek mensuplarını influencer veya UGC programına alamıyoruz; uygunsa Diyetisyen ya da Hekim / Kurum programına başvurabilirsiniz."], ["kontenjan", "Kontenjan dolu", "Bu dönem kontenjanımız doldu. Yeni dönem açıldığında size haber vereceğiz."]];
  function onayAd(p) { return { kurum: "Kurum aç", klinik: "Kurum aç", influencer: "Deneme ile onayla" }[p] || "Onayla"; }
  function mesaj(a, k) { var n = NED.filter(function (x) { return x[0] === k; })[0] || NED[0]; var kur = a[3] === "kurum" || a[3] === "klinik"; var ilk = kur ? "" : String(a[1] || "").split(" ")[0]; return "Merhaba" + (ilk ? " " + ilk : "") + ",\n\nMetabar Wise " + (PROG_UZUN[a[3]] || "") + " programına gösterdiğiniz ilgi için teşekkür ederiz. " + n[2] + "\n\nSevgiler,\nMetabar Wise"; }

  var CSS = '<style id="mwp-bas-css">' +
    '.mwpb-ust{display:flex;flex-wrap:wrap;align-items:center;gap:10px}.mwpb-ust p{margin:0;flex:1 1 320px;color:var(--muted)}' +
    '.mwpb{display:grid;grid-template-columns:340px minmax(0,1fr);gap:20px;align-items:start}' +
    '.mwpb-l{overflow:hidden}.mwpb-l>small{display:block;padding:14px 18px;font-size:11.5px;font-weight:700;letter-spacing:.08em;color:var(--muted)}' +
    '.mwpb-i{display:grid;grid-template-columns:1fr auto;gap:4px 10px;width:100%;text-align:left;padding:14px 18px;border:0;border-top:1px solid var(--line);border-left:3px solid transparent;background:#fff;cursor:pointer}.mwpb-i[aria-current=true]{background:var(--s2);border-left-color:var(--accent)}.mwpb-i:hover{background:var(--s2)}' +
    '.mwpb-i b{font-size:15px}.mwpb-i span.t{grid-column:1;font-size:13px;color:var(--muted)}.mwpb-i em{grid-column:2;grid-row:1/3;align-self:start;font-style:normal}.mwpb-i .mwp-chip.g{grid-column:1;justify-self:start}' +
    '.mwpb-d{padding:24px;display:flex;flex-direction:column;gap:18px;min-width:0}' +
    '.mwpb-hd{display:flex;gap:14px;align-items:center;flex-wrap:wrap}.mwpb-av{flex:none;width:48px;height:48px;border-radius:50%;display:grid;place-items:center;background:var(--accent);color:#fff;font-weight:800;font-size:16px}.mwpb-hd>div{flex:1;min-width:0}.mwpb-hd h2{margin:0;font-size:24px;font-weight:600}.mwpb-hd p{margin:2px 0 0;font-size:13.5px;color:var(--muted)}' +
    '.mwpb-fg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 24px;font-size:14px}.mwpb-fg span{display:block;color:var(--muted);font-size:12.5px}.mwpb-fg b{overflow-wrap:anywhere;font-weight:600}' +
    '.mwpb-ck{background:var(--s2);border-radius:16px;padding:14px 16px;display:flex;flex-direction:column;gap:8px;font-size:14px}.mwpb-ck>small{font-size:11.5px;font-weight:700;letter-spacing:.08em;color:var(--muted)}.mwpb-ck label{display:flex;gap:8px;align-items:center}.mwpb-ck .n{font-size:12.5px;color:var(--muted)}' +
    '.mwpb-on{display:flex;flex-wrap:wrap;gap:12px;align-items:center;font-size:13px;color:var(--muted)}.mwpb-on code{font-size:12.5px}.mwpb-on .btn-acc{background:var(--accent);border-color:var(--accent);color:#fff}' +
    '.mwpb-red{border-top:1px solid var(--line);padding-top:18px;display:flex;flex-direction:column;gap:12px}.mwpb-red h3{margin:0;font-size:18px;font-weight:600}.mwpb-red label{display:flex;flex-direction:column;gap:6px;font-weight:700;font-size:13px}' +
    '.mwpb-red select,.mwpb-red textarea{width:100%;border:1px solid var(--line-strong);border-radius:12px;padding:9px 12px;font:inherit;font-weight:400;line-height:1.5;background:#fff}' +
    '.mwpb-rb{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.mwpb-wa{background:#1a9a52!important;border-color:#1a9a52!important;color:#fff!important}.mwpb-rd{margin-left:auto}' +
    '.mwpb-bos{padding:28px;text-align:center;color:var(--muted)}.mwpb-not{font-size:13px;color:var(--muted);margin:0}' +
    '@media(max-width:1100px){.mwpb{grid-template-columns:1fr}}@media(max-width:600px){.mwpb-fg{grid-template-columns:1fr}.mwpb-d{padding:16px}.mwpb-rd{margin-left:0}}' +
    '</style>';

  function liste(D, y) {
    var r = y.rol();
    return (D.ba || []).filter(function (a) { return r === "tum" || y.rolGrup(a[3]) === r; }).sort(function (a, b) { return String(a[6] || "") < String(b[6] || "") ? -1 : 1; });
  }

  function ayrinti(a, y) {
    var prog = a[3] || "diyetisyen", ad = a[1] || String(a[2] || "").split("@")[0];
    var bas = String(ad).split(/\s+/).filter(function (w) { return !/^(dr|dyt|uzm)\.?$/i.test(w); }).slice(0, 2).map(function (w) { return w.charAt(0); }).join("").toLocaleUpperCase("tr-TR") || "?";
    var tStr = y.tarih(a[6], true), parca = String(a[5] || "").split(" · ").filter(Boolean);
    var resmi = prog === "diyetisyen" || prog === "hekim" || prog === "kurum" || prog === "klinik";
    var ck = (resmi ? '<label><input type="checkbox"> Diploma / tescil veya dernek üye numarasını doğruladım</label>' : '<label><input type="checkbox"> Hesabı ve örnek çalışmaları açtım, paylaşım dili uygun</label><label><input type="checkbox"> Sağlık meslek mensubu olmadığını kontrol ettim</label>') + '<label><input type="checkbox"> Aynı e-postayla önceki başvuru yok</label>';
    var etiket = prog === "ugc" ? "<code>uzmanonayli</code>, <code>ortak:ugc</code> eklenir; başvuru etiketleri kalkar." : "rol etiketi, kişisel kod ve hoş geldin e-postası Uygula’dan sonra oluşur.";
    var nk = prog === "ugc" || prog === "influencer" ? "ornek" : "eksik", msj = mesaj(a, nk);
    return '<section class="card mwpb-d" aria-live="polite"><div class="mwpb-hd"><span class="mwpb-av" aria-hidden="true">' + y.esc(bas) + '</span><div><h2 class="disp">' + y.esc(ad) + "</h2><p>" + y.esc((PROG_AD[prog] || prog) + " başvurusu" + (tStr ? " · " + tStr : "") + (a[4] ? " · " + a[4] : "")) + '</p></div><a class="btn" href="' + y.esc(y.musteri(a[0])) + '" target="_top">Shopify’da aç</a></div>' +
      '<div class="mwpb-fg"><div><span>E-posta</span><b>' + y.esc(a[2] || "—") + "</b></div><div><span>Şehir</span><b>" + y.esc(a[4] || "—") + "</b></div>" +
      (parca.length ? parca.map(function (p, i) { return "<div><span>" + (i ? "Ek bilgi" : "Başvuru bilgisi") + "</span><b>" + y.esc(p) + "</b></div>"; }).join("") : "<div><span>Başvuru bilgisi</span><b>—</b></div>") + "</div>" +
      '<div class="mwpb-ck"><small>KONTROLLER</small>' + ck + '<span class="n">Formun tüm alanları ve beyanlar Shopify müşteri kaydının etiketlerindedir (b-… ile başlar).</span></div>' +
      '<div class="mwpb-on"><button type="button" class="btn btn-acc" data-mwpb-onay="' + y.esc(a[0]) + '">' + y.esc(onayAd(prog)) + "</button><span>İşlemler’de önizlenir: " + etiket + "</span></div>" +
      '<div class="mwpb-red"><h3 class="disp">Reddet</h3><label>Ret nedeni<select data-mwpb-ned>' + NED.map(function (n) { return '<option value="' + n[0] + '"' + (n[0] === nk ? " selected" : "") + ">" + y.esc(n[1]) + "</option>"; }).join("") + "</select></label>" +
      '<label>Gönderilecek mesaj<textarea rows="6" data-mwpb-msj>' + y.esc(msj) + "</textarea></label>" +
      '<div class="mwpb-rb"><button type="button" class="btn" data-mwpb-kopya>Kopyala</button><a class="btn mwpb-wa" data-mwpb-wa href="' + y.esc("https://wa.me/?text=" + encodeURIComponent(msj)) + '" target="_blank" rel="noopener">WhatsApp ile gönder</a><a class="btn" data-mwpb-mail href="' + y.esc("mailto:" + encodeURIComponent(a[2] || "") + "?subject=" + encodeURIComponent("Metabar Wise başvurunuz") + "&body=" + encodeURIComponent(msj)) + '" target="_blank">E-posta</a>' +
      '<button type="button" class="btn btn-critical mwpb-rd" data-mwpb-red="' + y.esc(a[0]) + '">Reddet ve kaydet</button></div></div></section>';
  }

  function ciz(kap, D, y) {
    if (!document.getElementById("mwp-bas-css")) document.head.insertAdjacentHTML("beforeend", CSS);
    kap.__D = D;
    var L = liste(D, y);
    if (MWP.basvuruSec) { secili = MWP.basvuruSec; MWP.basvuruSec = null; }
    try { var ss = sessionStorage.getItem("mwp-basvuru-sec"); if (ss) { secili = ss; sessionStorage.removeItem("mwp-basvuru-sec"); } } catch (e) {}
    try { var hq = new URLSearchParams((location.hash.split("?")[1]) || "").get("id"); if (hq && !kap.__hq) { secili = hq; kap.__hq = 1; } } catch (e) {}
    var ust = '<div class="mwpb-ust"><p>Bir başvuruya tıklayın; bilgiler, kontroller ve onay / ret aynı yerde açılır. Liste saatlik özetten gelir.</p><span class="mwp-chip i">Bekleyen ' + L.length + '</span><button type="button" class="btn btn-tertiary" data-mwpb-eski>Anlık liste (eski ekran)</button></div>';
    if (!L.length) { kap.innerHTML = ust + '<section class="card mwpb-bos">Bekleyen başvuru yok.</section>'; bagla(kap, D, y); return; }
    if (!secili || !L.some(function (a) { return String(a[0]) === String(secili); })) secili = L[0][0];
    var h = ust + '<div class="mwpb"><section class="card mwpb-l" role="list"><small>EN ESKİ ÜSTTE</small>' + L.map(function (a) {
      var g = y.gunFark(a[6]), on = String(a[0]) === String(secili);
      return '<button type="button" role="listitem" class="mwpb-i" data-mwpb-sec="' + y.esc(a[0]) + '" aria-current="' + on + '"><b>' + y.esc(a[1] || a[2]) + '</b><em><span class="mwp-chip">' + y.esc(PROG_AD[a[3]] || a[3]) + '</span></em><span class="t">' + y.esc([a[4], String(a[5] || "").split(" · ")[0]].filter(Boolean).join(" · ")) + "</span>" +
        (g == null ? "" : '<span class="mwp-chip g ' + (g >= 6 ? "k" : g >= 3 ? "s" : "") + '">' + (g === 0 ? "Bugün" : g + " gün") + "</span>") + "</button>";
    }).join("") + "</section>" + ayrinti(L.filter(function (a) { return String(a[0]) === String(secili); })[0], y) + "</div>";
    kap.innerHTML = h;
    bagla(kap, D, y);
  }

  function bagla(kap, D, y) {
    if (kap.__mwpb) return;
    kap.__mwpb = true;
    function a(id) { return ((kap.__D || D).ba || []).filter(function (x) { return String(x[0]) === String(id); })[0]; }
    kap.addEventListener("click", function (e) {
      var t = e.target; if (!t.closest) return;
      var s = t.closest("[data-mwpb-sec]"); if (s) { secili = s.getAttribute("data-mwpb-sec"); MWP.ciz("basvurular", kap); var d = kap.querySelector(".mwpb-d"); if (d && window.innerWidth < 1100 && d.scrollIntoView) d.scrollIntoView({ block: "start" }); return; }
      if (t.closest("[data-mwpb-eski]")) { MWP.y.git("onay"); return; }
      var on = t.closest("[data-mwpb-onay]"); if (on) { var x = a(on.getAttribute("data-mwpb-onay")); if (x) MWP.y.islemAc({ is: "onay", prog: x[3] || "diyetisyen", id: x[0], kaynak: "Başvurular" }); return; }
      var rd = t.closest("[data-mwpb-red]"); if (rd) { var z = a(rd.getAttribute("data-mwpb-red")); if (z) MWP.y.islemAc({ is: "red", prog: z[3] || "diyetisyen", id: z[0], kaynak: "Başvurular" }); return; }
      if (t.closest("[data-mwpb-kopya]")) { var ta = kap.querySelector("[data-mwpb-msj]"); if (ta) MWP.y.kopyala(ta.value, "Mesaj kopyalandı"); return; }
    });
    kap.addEventListener("change", function (e) {
      var sel = e.target.closest && e.target.closest("[data-mwpb-ned]"); if (!sel) return;
      var x = a(secili); if (!x) return;
      var ta = kap.querySelector("[data-mwpb-msj]"); if (ta) { ta.value = mesaj(x, sel.value); guncelle(x); }
    });
    kap.addEventListener("input", function (e) { if (e.target.matches && e.target.matches("[data-mwpb-msj]")) { var x = a(secili); if (x) guncelle(x); } });
    function guncelle(x) {
      var ta = kap.querySelector("[data-mwpb-msj]"), m = ta ? ta.value : "";
      var wa = kap.querySelector("[data-mwpb-wa]"), ml = kap.querySelector("[data-mwpb-mail]");
      if (wa) wa.href = "https://wa.me/?text=" + encodeURIComponent(m);
      if (ml) ml.href = "mailto:" + encodeURIComponent(x[2] || "") + "?subject=" + encodeURIComponent("Metabar Wise başvurunuz") + "&body=" + encodeURIComponent(m);
    }
  }
  MWP.sayfalar.basvurular = { baslik: "Başvurular", ciz: ciz };
})();
