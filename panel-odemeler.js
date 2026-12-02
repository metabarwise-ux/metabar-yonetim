/* Metabar Wise Yönetim — Ödemeler (P5, Odemeler.dc.html).
   Veri: uzman.yonetim özeti (Akış 4). d satırı: [5] mod, [12] iade süresinde, [13] onaylı, [23] ödenen.
   uj (UGC işleri): [musteriId, ad, isKodu, asama, tarih, ucretTL, lisansBitis, not] — onaylandi/odendi aşamaları.
   Eski "Hakediş ödemeleri" sayfasındaki Odoo gider CSV'si, hakediş listesi CSV'si ve bilgi mesajı burada korunur.
   Bu sayfa veri yazmaz: "ödendi" işareti y.islemAc({is:'odeme', ...}) ile İşlemler ekranında uygulanır. */
(function () {
  'use strict';
  window.MWP = window.MWP || { sayfalar: {} };
  window.MWP.sayfalar = window.MWP.sayfalar || {};

  var AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  var ROL_AD = { diyetisyen: 'Diyetisyen', influencer: 'Influencer', kurum: 'Kurum', klinik: 'Kurum', hekim: 'Hekim', ugc: 'UGC' };
  var MODLAR = [['tum', 'Tümü'], ['nakit', 'Nakit'], ['kredi', 'Ürün kredisi'], ['ugc', 'UGC ücreti'], ['kazancsiz', 'Kazançsız']];
  var NF2 = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  // Sayfa durumu (yeniden çizimde korunur)
  var S = { mod: 'tum', secili: {}, donem: null };

  function num(n) { return Number(n) || 0; }
  function rolGrup(r) { r = String(r || '').toLowerCase(); if (r === 'hekim' || r === 'klinik' || r === 'kurum') return 'kurum'; if (r === 'ugc') return 'ugc'; if (r === 'influencer') return 'influencer'; return 'diyetisyen'; }
  function ayAnahtar(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }
  function donemler() {
    // Son üç ay; varsayılan geçen ay (ödemeler bir önceki dönem için yapılır)
    var n = new Date(), L = [];
    for (var i = 2; i >= 0; i--) { var d = new Date(n.getFullYear(), n.getMonth() - i, 1); L.push({ k: ayAnahtar(d), ad: AYLAR[d.getMonth()], uzun: AYLAR[d.getMonth()] + ' ' + d.getFullYear() }); }
    return L;
  }
  function donemAd(k) { var p = String(k || '').split('-'); var m = Number(p[1]); return m ? AYLAR[m - 1] + ' ' + p[0] : k; }

  function kalemler(D) {
    var L = [], ROW = {};
    (D.d || []).forEach(function (r) {
      var id = String(r[0] || ''); ROW[id] = r;
      var mod = r[5] || 'kredi', bek = num(r[12]), ona = num(r[13]), od = num(r[23]);
      var ad = r[1] || String(r[2] || '').split('@')[0] || 'İsimsiz';
      var o = { k: 'h-' + id, id: id, ad: ad, email: r[2] || '', kod: r[3] || '', rol: r[4] || 'diyetisyen', g: rolGrup(r[4]), mod: mod, bek: bek, ona: ona, od: od, kalan: 0, odenebilir: false };
      if (mod === 'nakit') {
        o.tur = 'Nakit hakediş';
        o.kalan = Math.max(0, Math.round((ona - od) * 100) / 100);
        o.odenebilir = o.kalan > 0;
        o.durum = o.kalan > 0 ? ['info', 'Ödemeye hazır'] : bek > 0 ? ['neutral', 'İade süresinde'] : od > 0 ? ['success', 'Ödendi'] : ['neutral', '—'];
        if (!(bek > 0 || ona > 0 || od > 0)) return;
      } else if (mod === 'kazancsiz') {
        o.tur = 'Kazançsız';
        o.durum = ['neutral', 'Kazanç yok'];
      } else {
        o.tur = 'Ürün kredisi';
        o.durum = ona > 0 ? ['success', 'Kredi onaylı'] : bek > 0 ? ['neutral', 'İade süresinde'] : ['neutral', '—'];
        if (!(bek > 0 || ona > 0)) return;
      }
      L.push(o);
    });
    (D.uj || []).forEach(function (u) {
      var asama = String(u[3] || '');
      if (asama !== 'onaylandi' && asama !== 'odendi') return;
      var id = String(u[0] || ''), r = ROW[id] || [], ucret = num(u[5]), od = asama === 'odendi';
      L.push({ k: 'u-' + id + '-' + (u[2] || ''), id: id, ad: u[1] || r[1] || 'İsimsiz', email: r[2] || '', kod: r[3] || '', rol: 'ugc', g: 'ugc', mod: 'ugc', tur: 'UGC iş ücreti' + (u[2] ? ' · ' + u[2] : ''), bek: 0, ona: ucret, od: od ? ucret : 0, kalan: !od ? ucret : 0, odenebilir: !od && ucret > 0, durum: od ? ['success', 'Ödendi'] : ucret > 0 ? ['info', 'Ödemeye hazır'] : ['warning', 'Ücret girilmemiş'], isKodu: u[2] || '' });
    });
    return L;
  }

  var CSS = '<style id="mwp-odemeler-css">' +
    '.mwpo{display:flex;flex-direction:column;gap:20px}' +
    '.mwpo-ust{display:flex;flex-wrap:wrap;justify-content:flex-end;align-items:center;gap:12px 20px}.mwpo-ust p{margin:0;max-width:640px}' +
    '.mwp-seg{display:inline-flex;gap:4px;padding:4px;border:1px solid var(--line);border-radius:999px;background:#fff}.mwp-seg button{border:0;background:none;border-radius:999px;padding:7px 16px;font-weight:700;font-size:13.5px;cursor:pointer;color:var(--ink)}.mwp-seg button[aria-pressed=true]{background:var(--ink);color:#fff}' +
    '.mwpo-k{grid-template-columns:repeat(auto-fit,minmax(170px,1fr))}.mwpo-bl{display:inline-flex;flex-wrap:wrap;gap:6px;align-items:center}.mwpo-mini{appearance:none;border:1px solid var(--line);background:#fff;border-radius:999px;padding:3px 10px;font:700 12px inherit;color:var(--brand-strong,#4a1275);cursor:pointer}.mwpo-km td,.mwpo-km th{padding:8px 6px}.mwpo-km td:first-child{min-width:0!important}'+
    '.mwpo-k .mw-kpi{padding:18px 20px;gap:6px}.mwpo-k .mw-kpi-v{font-size:28px}.mwpo-k .mw-kpi.is-on{border-color:var(--brand);box-shadow:inset 0 0 0 1px var(--brand)}' +
    '.mwpo-g{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:20px;align-items:start}' +
    '.mwpo-f{display:flex;flex-wrap:wrap;gap:8px;padding:16px 24px 12px}.mwpo-fb{border:1px solid var(--line);background:#fff;border-radius:999px;padding:5px 13px;font-weight:700;font-size:12.5px;color:var(--brand-strong);cursor:pointer}.mwpo-fb[aria-pressed=true]{background:var(--ink);border-color:var(--ink);color:#fff}' +
    '.mwpo-t td.num,.mwpo-t th.num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}.mwpo-t tr.is-sec td{background:#faf5ff}.mwpo .mw-table-wrap{margin:0}.mwpo-t th:first-child,.mwpo-t td:first-child{width:1%;min-width:0;padding-right:4px}.mwpo-t td:nth-child(2){min-width:140px}' +
    '.mwpo-ad{border:0;background:none;padding:0;font:inherit;font-weight:700;color:var(--ink);cursor:pointer;text-align:left}.mwpo-ad:hover{text-decoration:underline}.mwpo-ad small{display:none;font-weight:500;color:var(--muted)}' +
    '.mwpo-bar{display:flex;flex-wrap:wrap;align-items:center;gap:10px 12px;padding:14px 20px;background:var(--ink);color:#fff}.mwpo-bar b{flex:1 1 auto;font-size:15px}.mwpo-bar .btn{padding:8px 16px;font-size:13.5px}' +
    '.mwpo-bar .mwpo-hb{background:transparent;border-color:rgba(255,255,255,.4);color:#fff}.mwpo-bar .mwpo-hb:hover{border-color:#fff;color:#fff}' +
    '.mwpo-bar .mwpo-ok{background:var(--hl);border-color:var(--hl);color:var(--ink)}.mwpo-bar .mwpo-ok:hover{background:#ffd666;border-color:#ffd666;color:var(--ink)}' +
    '.mwpo-not{margin:0;padding:10px 20px 14px;font-size:12.5px;color:#e6dcf0;background:var(--ink)}' +
    '.mwpo-yan{display:flex;flex-direction:column;gap:16px}.mwpo-yan .mw-section{padding:20px;gap:8px}.mwpo-yan p{margin:0;font-size:13px;line-height:1.55;color:var(--muted)}.mwpo-yan .btn{align-self:flex-start;padding:7px 14px;font-size:13px}' +
    '.mwpo-bos{padding:28px 24px;text-align:center;color:var(--muted)}.mwpo-bos b{display:block;color:var(--ink);margin-bottom:4px}' +
    '@media (max-width:1180px){.mwpo-g{grid-template-columns:1fr}}' +
    '@media (max-width:640px){.mwpo-k{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.mwpo-k .mw-kpi{padding:14px}.mwpo-k .mw-kpi-v{font-size:22px}.mwpo-t .mwpo-hm{display:none}.mwpo-t td,.mwpo-t th{padding-left:8px;padding-right:8px}.mwpo-t td:first-child,.mwpo-t th:first-child{padding-left:16px}.mwpo-t td:last-child,.mwpo-t th:last-child{padding-right:16px}.mwpo-t td:nth-child(2){min-width:0}.mwpo-ad small{display:block}.mwpo-bar b{flex-basis:100%}.mwpo-f{padding:14px 16px 10px}}' +
    '</style>';

  function ciz(kap, D, y) {
    if (!document.getElementById('mwp-odemeler-css')) document.head.insertAdjacentHTML('beforeend', CSS);
    D = D || {};
    var esc = y.esc, DON = donemler();
    if (!S.donem || !DON.some(function (d) { return d.k === S.donem; })) S.donem = DON[1].k;
    var rol = y.rol ? y.rol() : 'tum';
    var TUM = kalemler(D).filter(function (x) { return rol === 'tum' || x.g === rol; });
    var say = { tum: 0 }; TUM.forEach(function (x) { if (x.mod === 'kazancsiz') return; say.tum++; say[x.mod] = (say[x.mod] || 0) + 1; });
    say.kazancsiz = TUM.filter(function (x) { return x.mod === 'kazancsiz'; }).length;
    if (S.mod !== 'tum' && !say[S.mod]) S.mod = 'tum';
    var gor = TUM.filter(function (x) { return S.mod === 'tum' ? x.mod !== 'kazancsiz' : x.mod === S.mod; });
    gor.sort(function (a, b) { return (b.odenebilir ? 1 : 0) - (a.odenebilir ? 1 : 0) || (b.kalan - a.kalan) || ((b.ona + b.bek) - (a.ona + a.bek)); });
    Object.keys(S.secili).forEach(function (k) { if (!gor.some(function (x) { return x.k === k && x.odenebilir; })) delete S.secili[k]; });

    var hazirT = 0, hazirK = {}, iade = 0, kredi = 0, odenen = 0;
    TUM.forEach(function (x) {
      if (x.odenebilir) { hazirT += x.kalan; hazirK[x.id] = 1; }
      iade += x.bek;
      if (x.mod === 'kredi') kredi += x.ona;
      if (x.mod === 'nakit' || x.mod === 'ugc') odenen += x.od;
    });
    var nHazir = Object.keys(hazirK).length;
    // v3.4 belge durumu (belge:<dönem>:<durum> → D.bl)
    var BL = D.bl || {};
    function belgeDurum(id) { var l = BL[id] || []; for (var i = 0; i < l.length; i++) if (l[i][0] === S.donem) return l[i][1]; return ''; }
    var belgeBek = {}; TUM.forEach(function (x) { if (x.odenebilir && x.mod === 'nakit' && belgeDurum(x.id) !== 'geldi') belgeBek[x.id] = 1; });
    var nBelge = Object.keys(belgeBek).length;
    // v3.4 son 30 gün rol bazlı satış (D.gs)
    var GS = D.gs || null, son30 = null;
    if (GS) {
      son30 = { diyetisyen: [0, 0, 0, 0], influencer: [0, 0, 0, 0], kurum: [0, 0, 0, 0] };
      var simdi = Date.now();
      Object.keys(GS).forEach(function (g) { var t = Date.parse(g + 'T12:00:00'); if (isNaN(t)) return; var gun = (simdi - t) / 864e5; var i = gun <= 30 ? 0 : gun <= 60 ? 2 : -1; if (i < 0) return;
        ['diyetisyen', 'influencer', 'kurum'].forEach(function (r) { var v = GS[g][r] || [0, 0]; son30[r][i] += Number(v[0]) || 0; son30[r][i + 1] += Number(v[1]) || 0; }); });
    }

    function kpi(t, v, s, on) { return '<div class="card mw-kpi' + (on ? ' is-on' : '') + '"><span class="eyebrow">' + esc(t) + '</span><div class="disp mw-kpi-v">' + esc(v) + '</div><div class="mw-kpi-s"><span>' + s + '</span></div></div>'; }

    var h = '<div class="mwpo">' +
      '<div class="mwpo-ust">' +
      '<div class="mwp-seg" role="group" aria-label="Ödeme dönemi">' + DON.map(function (d) { return '<button type="button" data-od-donem="' + d.k + '" aria-pressed="' + (S.donem === d.k) + '" title="' + esc(d.uzun) + '">' + esc(d.ad) + '</button>'; }).join('') + '</div></div>' +
      '<div class="mw-kpis mwpo-k">' +
      kpi('Ödemeye hazır', y.tl(hazirT), nHazir ? nHazir + ' ortak · onaylı, henüz ödenmemiş' : 'Ödemeye hazır tutar yok', hazirT > 0) +
      kpi('İade süresinde', y.tl(iade), '14 gün dolunca hazır olur') +
      kpi('Onaylı ürün kredisi', y.tl(kredi), 'Ortağın hesabına kredi olarak yansır') +
      kpi('Ödenen', y.tl(odenen), 'Özette kayıtlı toplam · KDV hariç') +
      kpi('Belge bekleyen', String(nBelge), nBelge ? 'ödemeye hazır nakit · ' + esc(donemAd(S.donem)) + ' belgesi gelmedi' : (D.bl ? 'Bu dönemin belgeleri tamam' : 'Belge kaydı henüz yok'), nBelge > 0) +
      '</div>';

    var BELGE_AD = { geldi: ['success', 'Geldi'], eksik: ['critical', 'Eksik'], bekleniyor: ['warning', 'Bekleniyor'] };
    function belgeHucre(x) {
      if (x.mod !== 'nakit') return '<span class="muted">—</span>';
      var b = belgeDurum(x.id), a = BELGE_AD[b] || ['neutral', 'Kayıt yok'];
      return '<span class="mwpo-bl"><span class="pill pill-' + a[0] + '">' + a[1] + '</span>' +
        (b !== 'geldi' ? '<button type="button" class="mwpo-mini" data-od-belge="' + esc(x.id) + '" data-durum="geldi">Geldi</button>' : '') +
        (b !== 'eksik' ? '<button type="button" class="mwpo-mini" data-od-belge="' + esc(x.id) + '" data-durum="eksik">Eksik</button>' : '') + '</span>';
    }
    var tablo;
    if (!gor.length) {
      tablo = '<div class="mwpo-bos"><b>' + (TUM.length ? 'Bu türde kalem yok' : 'Ödeme kalemi yok') + '</b>Ödenen siparişlerden doğan kazançlar 14 günlük iade süresiyle birlikte burada görünür.</div>';
    } else {
      var hazir = gor.filter(function (x) { return x.odenebilir; });
      var hepsi = hazir.length && hazir.every(function (x) { return S.secili[x.k]; });
      tablo = '<div class="mw-table-wrap"><table class="mw-table mwpo-t"><thead><tr><th>' + (hazir.length ? '<input type="checkbox" data-od-tum' + (hepsi ? ' checked' : '') + ' aria-label="Ödemeye hazır tümünü seç">' : '') + '</th><th>Ortak</th><th class="mwpo-hm">Tür</th><th class="num">Tutar</th><th>Durum</th><th class="mwpo-hm">Belge</th></tr></thead><tbody>' +
        gor.map(function (x) {
          var s = !!S.secili[x.k];
          return '<tr' + (s ? ' class="is-sec"' : '') + '><td>' + (x.odenebilir ? '<input type="checkbox" data-od-sec="' + esc(x.k) + '"' + (s ? ' checked' : '') + ' aria-label="' + esc(x.ad) + ' seç">' : '') + '</td>' +
            '<td><button type="button" class="mwpo-ad" data-od-kisi="' + esc(x.id) + '">' + esc(x.ad) + '<small>' + esc(x.tur) + '</small></button></td>' +
            '<td class="mwpo-hm">' + esc(x.tur) + '</td>' +
            '<td class="num"><b>' + tutar(x, y) + '</b></td>' +
            '<td><span class="pill pill-' + x.durum[0] + '">' + esc(x.durum[1]) + '</span></td>' +
            '<td class="mwpo-hm">' + belgeHucre(x) + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    }

    var sec = gor.filter(function (x) { return x.odenebilir && S.secili[x.k]; });
    var secT = 0; sec.forEach(function (x) { secT += x.kalan; });
    var plan = odemePlani(sec);
    var bar = '<div class="mwpo-bar"><b>' + (sec.length ? sec.length + ' seçili · ' + y.tl2(secT) : 'Ödemeye hazır satırları seçin') + '</b>' +
      '<button type="button" class="btn mwpo-hb" data-od-odoo>Odoo CSV</button>' +
      '<button type="button" class="btn mwpo-hb" data-od-liste>Liste CSV</button>' +
      '<button type="button" class="btn mwpo-ok" data-od-ode' + (plan.ok ? '' : ' disabled') + '>Seçilenleri ödendi işaretle</button></div>' +
      (plan.not ? '<p class="mwpo-not">' + esc(plan.not) + '</p>' : '');

    var tekKisi = (function () { var ids = {}; sec.forEach(function (x) { ids[x.id] = 1; }); var k = Object.keys(ids); return k.length === 1 ? k[0] : null; })();

    h += '<div class="mwpo-g"><section class="card mw-section mw-p0" aria-label="Ortak ödemeleri">' +
      '<div class="mwpo-f" role="group" aria-label="Ödeme türü">' + MODLAR.filter(function (m) { return m[0] === 'tum' || say[m[0]]; }).map(function (m) { return '<button type="button" class="mwpo-fb" data-od-mod="' + m[0] + '" aria-pressed="' + (S.mod === m[0]) + '">' + m[1] + ' ' + (say[m[0]] || 0) + '</button>'; }).join('') +
      (rol !== 'tum' ? '<span class="pill pill-neutral" style="align-self:center">' + esc(ROL_AD[rol] || rol) + ' filtresi</span>' : '') + '</div>' +
      tablo + (S.mod === 'kazancsiz' || !gor.length ? '' : bar) + '</section>' +
      '<aside class="mwpo-yan">' +
      '<section class="card mw-section"><h2 class="mw-h2 disp">Ödeme günü</h2><p>Belgesi gelmiş ve 14 günlük iade süresi dolmuş nakit hakedişler ödenebilir; nakit hakediş serbest meslek makbuzu veya e-arşiv fatura karşılığında ödenir. UGC ücretleri içerik onayından sonra 30 gün içinde ödenir.</p><p>İşaretlediğiniz ödemeler İşlemler ekranında önizlenip uygulanır ve ortağın panelinde “Ödendi” olarak görünür. Belgesi gelmeyen ödemeyi yapmayın.</p></section>' +
      '<section class="card mw-section"><h2 class="mw-h2 disp">Muhasebe aktarımı</h2><p><b>Odoo CSV</b>, ödemeye hazır hakedişleri ' + esc(donemAd(S.donem)) + ' dönemi için tedarikçi faturası (gider) olarak indirir; seçim varsa yalnız seçilenleri. Odoo’da Muhasebe › Tedarikçiler › Faturalar › İçe aktar ile yükleyin; ortak adları Odoo’daki iş ortağı adlarıyla aynı olmalı.</p>' +
      '<button type="button" class="btn" data-od-mesaj' + (tekKisi ? '' : ' disabled') + '>Bilgi mesajını kopyala</button><p style="font-size:12px">' + (tekKisi ? 'Seçili ortağa gönderilecek ödeme bilgisi mesajı.' : 'Mesaj için tek bir ortak seçin.') + '</p></section>' +
      (son30 ? '<section class="card mw-section"><h2 class="mw-h2 disp">Kampanya sonucu</h2><p style="font-size:12.5px">Son 30 gün, ortak kodlarıyla gelen satış (önceki 30 günle). Kampanya tarih aralıkları tema ayarlarında olduğundan uygulama bunları okuyamıyor; kampanya dönemine göre sonuç sitedeki yönetici panelinde.</p><table class="mw-table mwpo-km"><thead><tr><th>Rol</th><th class="num">Sipariş</th><th class="num">Ciro</th><th class="num">Değişim</th></tr></thead><tbody>' +
        [['diyetisyen', 'Diyetisyen'], ['influencer', 'Influencer'], ['kurum', 'Hekim / Kurum']].map(function (r) { var v = son30[r[0]], d = v[3] ? Math.round((v[1] - v[3]) / v[3] * 100) : null;
          return '<tr><td>' + r[1] + '</td><td class="num">' + v[0] + '</td><td class="num">' + y.tl(v[1]) + '</td><td class="num">' + (d == null ? (v[1] ? 'yeni' : '—') : '<span class="pill pill-' + (d >= 0 ? 'success' : 'critical') + '">' + (d >= 0 ? '+' : '') + d + '%</span>') + '</td></tr>'; }).join('') + '</tbody></table></section>' : '') +
      (D.uj ? '' : '<section class="card mw-section"><p>UGC iş ücretleri özete eklendiğinde bu listede ayrı satır olarak görünür.</p></section>') +
      '</aside></div></div>';

    kap.innerHTML = h;

    // ---- Olaylar ----
    kap.onclick = function (e) {
      var t = e.target; if (!t.closest) return;
      var d = t.closest('[data-od-donem]'); if (d) { S.donem = d.getAttribute('data-od-donem'); ciz(kap, D, y); return; }
      var m = t.closest('[data-od-mod]'); if (m) { S.mod = m.getAttribute('data-od-mod'); ciz(kap, D, y); return; }
      var bb = t.closest('[data-od-belge]'); if (bb) { y.islemAc({ is: 'belge', id: bb.getAttribute('data-od-belge'), donem: S.donem, durum: bb.getAttribute('data-durum'), kaynak: 'Ödemeler' }); return; }
      var k = t.closest('[data-od-kisi]'); if (k) { var kid = k.getAttribute('data-od-kisi'); if (y.kisiAc) y.kisiAc(kid); return; }
      if (t.closest('[data-od-liste]')) { listeCsv(gor, sec, y); return; }
      if (t.closest('[data-od-odoo]')) { odooCsv(TUM, sec, y); return; }
      if (t.closest('[data-od-ode]')) { if (plan.ok) y.islemAc(plan.islem); return; }
      if (t.closest('[data-od-mesaj]')) {
        if (!tekKisi) return;
        var xs = sec.filter(function (x) { return x.id === tekKisi; }), top = 0; xs.forEach(function (x) { top += x.kalan; });
        var ilk = String(xs[0].ad || '').split(' ')[0];
        y.kopyala('Merhaba ' + ilk + ',\n\n' + donemAd(S.donem) + ' dönemi ' + (xs[0].mod === 'ugc' ? 'UGC iş ücreti' : 'hakediş') + ' ödemeniz (' + y.tl2(top) + ') hesabınıza gönderildi. Ödeme kaydı panelinizde de görünür.\n\nTeşekkür ederiz,\nMetabar Wise');
        return;
      }
    };
    kap.onchange = function (e) {
      var t = e.target; if (!t.closest) return;
      if (t.closest('[data-od-tum]')) {
        gor.forEach(function (x) { if (!x.odenebilir) return; if (t.checked) S.secili[x.k] = 1; else delete S.secili[x.k]; });
        ciz(kap, D, y); var t2 = kap.querySelector('[data-od-tum]'); if (t2) t2.focus(); return;
      }
      var c = t.closest('[data-od-sec]'); if (!c) return;
      var key = c.getAttribute('data-od-sec'); if (c.checked) S.secili[key] = 1; else delete S.secili[key];
      ciz(kap, D, y);
      var yeni = [].slice.call(kap.querySelectorAll('[data-od-sec]')).filter(function (i) { return i.getAttribute('data-od-sec') === key; })[0]; if (yeni) yeni.focus();
    };
  }

  // Seçimden İşlemler bağlantısı: nakit hakedişler toplu (kişi başı tutar, id sırasıyla virgüllü liste);
  // UGC ücreti iş koduna bağlı olduğundan tek tek işaretlenir.
  function odemePlani(sec) {
    if (!sec.length) return { ok: false, not: '' };
    var ugc = sec.filter(function (x) { return x.mod === 'ugc'; }), nakit = sec.filter(function (x) { return x.mod !== 'ugc'; });
    if (ugc.length && (nakit.length || ugc.length > 1)) return { ok: false, not: 'UGC iş ücretleri iş koduna göre tek tek işaretlenir; bir UGC satırını tek başına seçin.' };
    if (ugc.length) { var u = ugc[0]; return { ok: true, islem: { is: 'odeme', id: u.id, tutar: fmt(u.kalan), kalem: 'ugc', kod: u.isKodu, donem: S.donem, kaynak: 'Ödemeler' } }; }
    var top = {}, sira = [];
    nakit.forEach(function (x) { if (!(x.id in top)) { top[x.id] = 0; sira.push(x.id); } top[x.id] += x.kalan; });
    return { ok: true, islem: { is: 'odeme', id: sira.join(','), tutar: sira.map(function (i) { return fmt(top[i]); }).join(','), kalem: 'hakedis', donem: S.donem, kaynak: 'Ödemeler' } };
  }
  function fmt(n) { return String(Math.round((Number(n) || 0) * 100) / 100); }

  function tutar(x, y) { var v = x.odenebilir ? x.kalan : x.durum[1] === 'İade süresinde' ? x.bek : x.durum[1] === 'Ödendi' ? x.od : x.mod === 'kredi' ? x.ona : 0; return v ? y.tl2(v) : '—'; }

  function hucre(v, ayrac) { v = String(v == null ? '' : v); var re = ayrac === ';' ? /[";\r\n]/ : /[",\r\n]/; return re.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function indir(ad, txt) {
    try {
      var blob = new Blob([txt], { type: 'text/csv;charset=utf-8' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = ad; document.body.appendChild(a); a.click();
      setTimeout(function () { try { URL.revokeObjectURL(a.href); } catch (e) {} a.remove(); }, 800);
    } catch (e) {}
    window.__mwpSonCsv = { ad: ad, txt: txt };
  }
  function bugun() { var g = new Date(); g.setMinutes(g.getMinutes() - g.getTimezoneOffset()); return g.toISOString().slice(0, 10); }

  function listeCsv(gor, sec, y) {
    var L = sec.length ? sec : gor;
    function para(n) { return NF2.format(Number(n) || 0).replace(/\./g, ''); }
    var rows = [['Ortak', 'E-posta', 'Kod', 'Rol', 'Tür', 'İade süresinde', 'Onaylı', 'Ödenen', 'Kalan', 'Durum', 'Müşteri ID']];
    L.forEach(function (x) { rows.push([x.ad, x.email, x.kod, ROL_AD[x.rol] || x.rol, x.tur, para(x.bek), para(x.ona), para(x.od), para(x.kalan), x.durum[1], x.id]); });
    indir('metabar-odemeler-' + bugun() + '.csv', '﻿' + rows.map(function (r) { return r.map(function (c) { return hucre(c, ';'); }).join(';'); }).join('\r\n') + '\r\n');
    if (y.toast) y.toast(L.length + ' satır indirildi');
  }

  // Odoo tedarikçi faturası içe aktarma biçimi (eski Hakediş ödemeleri sayfasıyla aynı)
  function odooCsv(TUM, sec, y) {
    var L = (sec.length ? sec : TUM.filter(function (x) { return x.odenebilir; })).filter(function (x) { return x.odenebilir && x.mod !== 'kredi' && x.mod !== 'kazancsiz'; });
    if (!L.length) { if (y.toast) y.toast('Ödemeye hazır hakediş yok'); return; }
    var p = S.donem.split('-'), son = new Date(+p[0], +p[1], 0);
    var tarih = son.getFullYear() + '-' + String(son.getMonth() + 1).padStart(2, '0') + '-' + String(son.getDate()).padStart(2, '0');
    var rows = [['move_type', 'partner_id', 'invoice_date', 'ref', 'invoice_line_ids/name', 'invoice_line_ids/quantity', 'invoice_line_ids/price_unit']];
    L.forEach(function (x) {
      var ugc = x.mod === 'ugc';
      rows.push(['in_invoice', x.ad, tarih, (ugc ? 'UGC-' + (x.isKodu || x.id) + '-' : 'HAKEDIS-' + (x.kod || x.id) + '-') + S.donem, S.donem + ' dönemi ' + (ugc ? 'UGC iş ücreti (' + (x.isKodu || '') + ')' : 'iş ortaklığı hakedişi (' + (x.kod || x.email) + ')'), 1, x.kalan.toFixed(2)]);
    });
    indir('odoo-hakedis-' + S.donem + '.csv', '﻿' + rows.map(function (r) { return r.map(function (c) { return hucre(c, ','); }).join(','); }).join('\r\n') + '\r\n');
    if (y.toast) y.toast(L.length + ' gider kaydı hazırlandı');
  }

  window.MWP.sayfalar.odemeler = { baslik: 'Ödemeler', ciz: ciz, _kalemler: kalemler, _plan: odemePlani };
})();
