/* Metabar Wise Yönetim — UGC işleri (tasarım: Ugc.dc.html).
   Özet kutuları, iş panosu (talep → ödeme), kullanım hakkı takvimi ve iş talepleri.
   Veri: mağaza meta alanı uzman.yonetim özeti (Akış 4, v3.3) — uj = [musteriId, ad, isKodu, asama, tarih, ucretTL, lisansBitis, not].
   Aşamalar UGC etiketleriyle aynı (ugc:KOD:DURUM:TARİH): talep, onay, kargo, uretim, teslim, revizyon, onaylandi, odendi, iptal.
   Hiçbir şey yazmaz: kart Kişi kartını açar, durum değişikliği İşlemler ekranına (y.islemAc) gider. */
(function () {
  'use strict';
  var GUN = 864e5;
  var TESLIM_GUN = 10; // sihirbazdaki varsayılan çekim (teslim) süresi
  var ODEME_GUN = 30;  // sihirbazdaki varsayılan ödeme süresi
  var HAK_AY = 12;     // ugchak etiketi yoksa tahmini kullanım hakkı (ay)

  var KOLON = [
    ['talep', 'Talep', ['talep']],
    ['onay', 'Onay', ['onay']],
    ['kargo', 'Kargo', ['kargo']],
    ['cekim', 'Çekim', ['uretim']],
    ['inceleme', 'İnceleme', ['teslim', 'revizyon']],
    ['odeme', 'Ödeme', ['onaylandi']]
  ];
  function kolonu(a) { a = String(a || '').toLowerCase(); for (var i = 0; i < KOLON.length; i++) if (KOLON[i][2].indexOf(a) > -1) return KOLON[i][0]; return null; }
  function tarih(t) { if (!t) return null; var x = new Date(String(t).length <= 10 ? t + 'T12:00:00' : t); return isNaN(x) ? null : x; }
  function kisa(d) { return d ? d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }) : '—'; }
  function uzun(d) { return d ? d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'; }
  function gunSonra(d, n) { var x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; }
  function kalan(d) { return d ? Math.ceil((d.getTime() - Date.now()) / GUN) : null; }
  function gecen(d) { return d ? Math.max(0, Math.floor((Date.now() - d.getTime()) / GUN)) : null; }

  function isler(D) {
    return (D.uj || []).map(function (r) {
      var x = { id: String(r[0] || ''), ad: r[1] || 'İsimsiz', kod: String(r[2] || '').toUpperCase(), asama: String(r[3] || '').toLowerCase(), t: tarih(r[4]), ucret: Number(r[5]) || 0, lisans: tarih(r[6]), not: r[7] || '', tahmin: false };
      if (!x.lisans && x.t && (x.asama === 'onaylandi' || x.asama === 'odendi')) { var l = new Date(x.t.getTime()); l.setMonth(l.getMonth() + HAK_AY); x.lisans = l; x.tahmin = true; }
      return x;
    }).filter(function (x) { return x.kod || x.id; });
  }
  function takipNo(D, id) {
    var g = (D.gn || []).filter(function (r) { return String(r[0]) === id && r[4]; });
    return g.length ? String(g[g.length - 1][4]) : '';
  }

  var CSS = '<style id="mwp-ugc-css">' +
    '.mwp-u{display:flex;flex-direction:column;gap:20px;min-width:0}' +
    '.mwp-u-k{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}' +
    '.mwp-u-k .eyebrow{color:var(--muted)}.mwp-u .mw-table-wrap{margin:0}.mwp-u-k .mw-kpi{padding:18px 20px;gap:6px}.mwp-u-k .mw-kpi-v{font-size:28px}' +
    '.mwp-u-hap{display:inline-flex;align-self:flex-start;border-radius:999px;padding:2px 10px;font-size:12px;font-weight:700;background:var(--brand-soft);color:var(--brand-strong)}.mwp-u-hap.k{background:var(--bad-soft);color:var(--bad)}' +
    '.mwp-u-pano{padding:16px;container-type:inline-size}' +
    '.mwp-u-kw{display:grid;grid-template-columns:repeat(6,minmax(170px,1fr));gap:12px;overflow-x:auto;padding-bottom:4px}' +
    '.mwp-u-kol{background:var(--s3);border-radius:16px;padding:12px;min-width:0;display:flex;flex-direction:column;gap:10px}' +
    '.mwp-u-kol h3{margin:0;display:flex;justify-content:space-between;align-items:center;font-size:12px;font-weight:800;letter-spacing:.06em;color:var(--brand-strong)}' +
    '.mwp-u-kol ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px}' +
    '.mwp-u-c{background:#fff;border:1px solid transparent;border-radius:12px;padding:12px 13px;display:flex;flex-direction:column;gap:4px;cursor:pointer}' +
    '.mwp-u-c:hover{border-color:var(--line);box-shadow:0 2px 8px rgba(29,10,44,.06)}.mwp-u-c:focus-visible{outline:2px solid var(--brand);outline-offset:2px}' +
    '.mwp-u-ch{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:2px}' +
    '.mwp-u-kod{display:inline-block;border-radius:999px;padding:1px 10px;font-size:12px;font-weight:800;background:var(--ink);color:#fff}' +
    '.mwp-u-b{display:inline-block;white-space:nowrap;border-radius:999px;padding:1px 9px;font-size:12px;font-weight:700;background:var(--brand-soft);color:var(--brand-strong)}.mwp-u-b.s{background:var(--hl-soft);color:var(--warn)}.mwp-u-b.k{background:var(--bad-soft);color:var(--bad)}.mwp-u-b.y{background:var(--ok-soft);color:var(--ok)}' +
    '.mwp-u-c b{font-size:14px}.mwp-u-c .muted{font-size:12.5px}.mwp-u-bos{color:var(--muted);font-size:13px;padding:4px 2px}' +
    '.mwp-u-alt{display:grid;grid-template-columns:minmax(0,2.2fr) minmax(260px,1fr);gap:20px;align-items:start}' +
    '.mwp-u-tal{padding:20px;display:flex;flex-direction:column;gap:14px}.mwp-u-tal ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:14px}' +
    '.mwp-u-tal li{display:flex;flex-direction:column;gap:3px;padding-bottom:12px;border-bottom:1px solid var(--line)}.mwp-u-tal li div{display:flex;justify-content:space-between;gap:8px}.mwp-u-tal li small{color:var(--muted);font-size:12.5px}' +
    '.mwp-u-bar{height:8px;border-radius:999px;background:var(--brand-soft);overflow:hidden}.mwp-u-bar i{display:block;height:100%;background:var(--accent);border-radius:999px}' +
    '.mwp-u-not{margin:0;color:var(--muted);font-size:12.5px}' +
    '.mwp-u-c.is-sur{opacity:.45}.mwp-u-kol.is-ust{outline:2px dashed var(--brand);outline-offset:-2px;background:var(--brand-soft)}' +
    '.mwp-u .mw-table td:first-child{min-width:150px}' +
    '.mwp-u-ad{all:unset;cursor:pointer;font-weight:600}.mwp-u-ad:hover{text-decoration:underline}.mwp-u-ad:focus-visible{outline:2px solid var(--brand);outline-offset:2px;border-radius:4px}' +
    '@media (max-width:1100px){.mwp-u-alt{grid-template-columns:1fr}}' +
    '@media (max-width:899px){.mwp-u-k{grid-template-columns:repeat(2,minmax(0,1fr))}}' +
    '@media (max-width:599px){.mwp-u-kw{grid-template-columns:none;grid-auto-flow:column;grid-auto-columns:minmax(220px,82%);scroll-snap-type:x mandatory}.mwp-u-kol{scroll-snap-align:start}.mwp-u .mw-head{align-items:flex-start}}' +
    '</style>';

  function kpi(esc, l, v, s, ton, hap) {
    return '<div class="card mw-kpi"><div class="mw-kpi-h"><span class="eyebrow">' + esc(l) + '</span></div><div class="disp mw-kpi-v">' + v + '</div>' +
      (hap ? '<span class="mwp-u-hap' + (ton === 'k' ? ' k' : '') + '">' + esc(s) + '</span>' : '<div class="mw-kpi-n' + (ton === 'k' ? '" style="color:var(--bad)' : ton === 's' ? '" style="color:var(--warn)' : '') + '">' + esc(s) + '</div>') + '</div>';
  }

  function kart(D, esc, tl, x) {
    var k = kolonu(x.asama), meta = '', bayrak = '';
    if (k === 'talep') meta = 'Talep ' + kisa(x.t);
    else if (k === 'onay') { meta = 'Onay ' + kisa(x.t); if (gecen(x.t) >= 2) bayrak = '<span class="mwp-u-b s">kargo bekliyor</span>'; }
    else if (k === 'kargo') { var tk = takipNo(D, x.id); meta = 'Kargoda' + (tk ? ' · takip ' + tk : ' · ' + kisa(x.t)); }
    else if (k === 'cekim') {
      var son = x.t ? gunSonra(x.t, TESLIM_GUN) : null, kal = kalan(son);
      meta = 'Son teslim ~' + kisa(son);
      if (kal != null) bayrak = kal < 0 ? '<span class="mwp-u-b k">' + (-kal) + ' gün gecikti</span>' : kal <= 3 ? '<span class="mwp-u-b s">' + kal + ' gün kaldı</span>' : '';
    } else if (k === 'inceleme') {
      meta = 'Teslim ' + kisa(x.t);
      if (x.asama !== 'teslim') bayrak = '<span class="mwp-u-b">düzeltme istendi</span>';
      else if (gecen(x.t) >= 3) bayrak = '<span class="mwp-u-b s">' + gecen(x.t) + ' gündür bekliyor</span>';
    } else if (k === 'odeme') {
      var sinir = x.t ? kalan(gunSonra(x.t, ODEME_GUN)) : null;
      meta = 'Onay ' + kisa(x.t) + (x.ucret ? ' · ' + tl(x.ucret) : '');
      if (sinir != null) bayrak = sinir < 0 ? '<span class="mwp-u-b k">ödeme süresi geçti</span>' : '<span class="mwp-u-b' + (sinir <= 7 ? ' k' : '') + '">' + ODEME_GUN + ' güne ' + sinir + ' gün</span>';
    }
    return '<li class="mwp-u-c" data-kisi="' + esc(x.id) + '" data-kod="' + esc(x.kod) + '" data-kol="' + esc(k) + '" draggable="true" tabindex="0" role="button" aria-label="' + esc(x.kod + ' · ' + x.ad + ' · kişi kartını aç; Alt+ok tuşlarıyla aşamayı değiştir') + '">' +
      '<div class="mwp-u-ch"><span class="mwp-u-kod">' + esc(x.kod || '—') + '</span>' + bayrak + '</div>' +
      '<b>' + esc(x.ad) + '</b>' + (x.not ? '<span class="muted">' + esc(x.not) + '</span>' : '') +
      '<span class="muted">' + esc(meta) + '</span></li>';
  }

  // İş talepleri: iş kodu başına üretici ve açık iş sayısı. İş adı ve kontenjan tema ayarındadır; özette yok, uydurulmaz.
  function talepKart(esc, L) {
    var G = {};
    L.forEach(function (x) { if (!x.kod || x.asama === 'iptal') return; var g = G[x.kod] = G[x.kod] || { acik: 0, top: 0 }; g.top++; if (x.asama !== 'odendi') g.acik++; });
    var kod = Object.keys(G).sort();
    return '<section class="card mwp-u-tal" aria-label="İş talepleri"><h2 class="mw-h2 disp">İş talepleri</h2>' +
      (kod.length ? '<ul>' + kod.map(function (k) {
        var g = G[k], oran = g.top ? Math.round((g.top - g.acik) / g.top * 100) : 0;
        return '<li><div><b>' + esc(k) + '</b><span class="muted">' + g.top + ' üretici</span></div>' +
          '<div class="mwp-u-bar" role="img" aria-label="' + esc(k + ': ' + (g.top - g.acik) + ' / ' + g.top + ' iş tamamlandı') + '"><i style="width:' + oran + '%"></i></div>' +
          '<small>' + (g.acik ? g.acik + ' açık iş · ' + (g.top - g.acik) + ' tamamlandı' : 'tümü tamamlandı') + '</small></li>';
      }).join('') + '</ul>' : '<p class="mwp-u-not">Henüz iş yok.</p>') +
      '<p class="mwp-u-not">İş adı, ücret ve kontenjan tema ayarlarındaki “UGC iş talebi” bloklarındadır.</p>' +
      '<a class="btn" href="shopify:admin/themes/current/editor?previewPath=' + encodeURIComponent('/pages/uzman-paneli') + '" target="_top">Yeni iş talebi ekle</a></section>';
  }

  function ciz(kap, D, y) {
    D = D || {};
    window.MWP = window.MWP || { sayfalar: {} };
    window.MWP.D = window.MWP.D || D;
    if (!document.getElementById('mwp-ugc-css')) document.head.insertAdjacentHTML('beforeend', CSS);
    var esc = y.esc, tl = y.tl;
    var VAR = Array.isArray(D.uj);
    var L = isler(D);
    var acik = L.filter(function (x) { return x.asama !== 'odendi' && x.asama !== 'iptal' && kolonu(x.asama); });
    var uretici = {}; acik.forEach(function (x) { uretici[x.id || x.ad] = 1; });
    var inc = acik.filter(function (x) { return kolonu(x.asama) === 'inceleme'; });
    var incOrt = inc.length ? inc.reduce(function (s, x) { return s + (gecen(x.t) || 0); }, 0) / inc.length : 0;
    var od = acik.filter(function (x) { return kolonu(x.asama) === 'odeme'; });
    var odTop = od.reduce(function (s, x) { return s + x.ucret; }, 0);
    var odSinir = od.map(function (x) { return x.t ? kalan(gunSonra(x.t, ODEME_GUN)) : null; }).filter(function (v) { return v != null; });
    var minSinir = odSinir.length ? Math.min.apply(null, odSinir) : null;
    var lis = L.filter(function (x) { return x.lisans && (x.asama === 'onaylandi' || x.asama === 'odendi'); }).sort(function (a, b) { return a.lisans - b.lisans; });
    var lis30 = lis.filter(function (x) { var f = kalan(x.lisans); return f != null && f <= 30; });
    var ugcBa = (D.ba || []).filter(function (a) { return a[3] === 'ugc'; }).length;
    var rol = typeof y.rol === 'function' ? y.rol() : 'tum';

    var h = '<div class="mwp-u">' +
      '<div class="mw-head"><div><h1 class="mw-h1 disp">UGC işleri</h1><p class="mw-lead">Her iş, talepten ödemeye kadar bir sütunda ilerler. Kartı açıp durumunu İşlemler ekranından tek tıkla değiştirin.</p></div>' +
      '<div class="mw-head-r"><a class="btn" href="shopify:admin/themes/current/editor?previewPath=' + encodeURIComponent('/pages/uzman-paneli') + '" target="_top">İş talepleri</a>' +
      '<button type="button" class="btn btn-primary" style="background:var(--accent);border-color:var(--accent)" data-mwpu-git="basvurular">Başvurular' + (ugcBa ? ' ' + ugcBa : '') + '</button></div></div>';
    if (rol === 'diyetisyen' || rol === 'kurum') h += '<div class="mw-banner mw-banner-warning" style="padding:12px 16px;border-radius:14px;background:var(--hl-soft);color:var(--warn)">Rol filtresi “' + (rol === 'kurum' ? 'Hekim / Kurum' : 'Diyetisyen') + '” seçili; UGC işleri bu role ait değil, yine de tümü gösteriliyor.</div>';

    if (!VAR) {
      h += '<section class="card mw-section"><h2 class="mw-h2 disp">İş panosu, özete UGC iş verisi eklenince açılır.</h2><p class="muted" style="margin:0">Saatlik özet UGC iş etiketlerini (ugc:KOD:DURUM:TARİH) henüz taşımıyor. İş durumlarını İşlemler ekranından güncelleyebilirsiniz.</p></section>';
    } else {
      h += '<div class="mwp-u-k">' +
        kpi(esc, 'Açık iş', String(acik.length), Object.keys(uretici).length + ' üretici') +
        kpi(esc, 'İncelemede', String(inc.length), inc.length ? 'ortalama ' + incOrt.toLocaleString('tr-TR', { maximumFractionDigits: 1 }) + ' gün bekliyor' : 'bekleyen teslim yok', inc.length ? 's' : '') +
        kpi(esc, 'Ödeme bekleyen', esc(tl(odTop)), minSinir != null ? ODEME_GUN + ' gün sınırına ' + minSinir + ' gün' : 'bekleyen ödeme yok', minSinir != null && minSinir <= 7 ? 'k' : '', minSinir != null) +
        kpi(esc, 'Lisansı 30 günde biten', String(lis30.length), lis30.length ? 'reklamdan kaldırılmalı' : 'yaklaşan bitiş yok', lis30.length ? 'k' : '') +
        '</div>';

      h += '<section class="card mwp-u-pano" aria-label="İş panosu">';
      if (!acik.length) h += '<div class="mw-section"><b>Açık UGC işi yok.</b><span class="muted">Yeni talepler panelden geldiğinde burada görünür.</span></div>';
      else {
        h += '<div class="mwp-u-kw">' + KOLON.map(function (c) {
          var ic = acik.filter(function (x) { return kolonu(x.asama) === c[0]; }).sort(function (a, b) { return (a.t || 0) - (b.t || 0); });
          return '<section class="mwp-u-kol" data-ugc-kol="' + c[0] + '" aria-label="' + esc(c[1]) + ' sütunu, ' + ic.length + ' iş"><h3><span>' + esc(c[1].toLocaleUpperCase('tr-TR')) + '</span><span>' + ic.length + '</span></h3><ul>' +
            (ic.length ? ic.map(function (x) { return kart(D, esc, tl, x); }).join('') : '<li class="mwp-u-bos">—</li>') + '</ul></section>';
        }).join('') + '</div>';
      }
      var bitti = L.filter(function (x) { return x.asama === 'odendi'; }).length, iptal = L.filter(function (x) { return x.asama === 'iptal'; }).length;
      h += '<p class="mwp-u-not" style="margin-top:12px">' + (bitti ? bitti + ' iş ödendi ve kapandı. ' : '') + (iptal ? iptal + ' iş iptal. ' : '') + (D.kes ? 'Özet boyut sınırı nedeniyle liste kısaltıldı. ' : '') + 'Kartı başka sütuna sürükleyerek (ya da kart seçiliyken Alt + ←/→) aşamayı değiştirin; değişiklik İşlemler ekranında önizlenip uygulanır. Çekim süresi teslim alındıktan sonra ' + TESLIM_GUN + ' gün, ödeme süresi içerik onayından sonra ' + ODEME_GUN + ' gün varsayılır.</p></section>';

      h += '<div class="mwp-u-alt"><section class="card mw-section mw-p0" aria-label="Kullanım hakkı takvimi"><div style="padding:20px 24px 12px"><h2 class="mw-h2 disp">Kullanım hakkı takvimi</h2><p class="muted" style="margin:4px 0 0">Onaylanan her UGC içeriği, sözleşmedeki bitiş tarihiyle.</p></div>';
      if (!lis.length) h += '<p class="muted" style="margin:0;padding:0 24px 20px">Takvimde içerik yok. Onaylanan işlerin kullanım hakkı bitişi (ugchak etiketi) burada listelenir.</p>';
      else {
        h += '<div class="mw-table-wrap"><table class="mw-table"><thead><tr><th scope="col">İçerik</th><th scope="col">Üretici</th><th scope="col">Bitiş</th><th scope="col">Kalan</th></tr></thead><tbody>' +
          lis.map(function (x) {
            var f = kalan(x.lisans);
            var kl = f < 0 ? '<span class="pill pill-critical">süresi doldu</span>' : f <= 30 ? '<span class="pill pill-critical">' + f + ' gün</span>' : f <= 90 ? '<span class="pill pill-warning">' + f + ' gün</span>' : '<span class="pill pill-success">' + (f >= 60 ? Math.round(f / 30) + ' ay' : f + ' gün') + '</span>';
            return '<tr><td>' + esc(x.kod) + (x.not ? ' · ' + esc(x.not) : '') + '</td><td><button type="button" class="mwp-u-ad" data-kisi="' + esc(x.id) + '">' + esc(x.ad) + '</button></td><td>' + (x.tahmin ? '~' : '') + esc(uzun(x.lisans)) + (x.tahmin ? '<div class="muted" style="font-size:12px">tahmini · ugchak etiketi yok</div>' : '') + '</td><td>' + kl + '</td></tr>';
          }).join('') + '</tbody></table></div><p class="mwp-u-not" style="padding:12px 24px 18px">Bitişten sonra içeriği yeni kampanyada kullanmayın; yayındaki reklamları en geç 15 gün içinde durdurun.</p>';
      }
      h += '</section>' + talepKart(esc, L) + '</div>';
    }
    h += '</div>';
    kap.innerHTML = h;

    if (!kap.__mwpUgc) {
      kap.__mwpUgc = 1;
      kap.addEventListener('click', function (e) {
        var t = e.target; if (!t.closest) return;
        var g = t.closest('[data-mwpu-git]'); if (g) { y.git(g.getAttribute('data-mwpu-git')); return; }
        var k = t.closest('[data-kisi]');
        if (k && kap.contains(k) && !e.defaultPrevented) { e.preventDefault(); e.stopPropagation(); y.kisiAc(k.getAttribute('data-kisi')); }
      });
      // v3.4 sürükle-bırak: kart başka sütuna bırakılınca İşlemler ekranı yeni aşamayla açılır (önizleme; otomatik yazma yok)
      var HEDEF = { talep: 'talep', onay: 'onay', kargo: 'kargo', cekim: 'uretim', inceleme: 'teslim', odeme: 'onaylandi' };
      var SIRA = ['talep', 'onay', 'kargo', 'cekim', 'inceleme', 'odeme'];
      function tasi(li, kol) {
        if (!li || !kol || li.getAttribute('data-kol') === kol || !HEDEF[kol]) return;
        y.islemAc({ is: 'ugcis', id: li.getAttribute('data-kisi'), kod: li.getAttribute('data-kod'), durum: HEDEF[kol], kaynak: 'UGC panosu' });
      }
      var surulen = null;
      kap.addEventListener('dragstart', function (e) { var li = e.target.closest && e.target.closest('li[data-kod]'); if (!li) return; surulen = li; li.classList.add('is-sur'); try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', li.getAttribute('data-kod')); } catch (x) {} });
      kap.addEventListener('dragend', function () { if (surulen) surulen.classList.remove('is-sur'); surulen = null; [].slice.call(kap.querySelectorAll('.is-ust')).forEach(function (n) { n.classList.remove('is-ust'); }); });
      kap.addEventListener('dragover', function (e) { var kol = e.target.closest && e.target.closest('[data-ugc-kol]'); if (!kol || !surulen) return; e.preventDefault(); [].slice.call(kap.querySelectorAll('.is-ust')).forEach(function (n) { if (n !== kol) n.classList.remove('is-ust'); }); kol.classList.add('is-ust'); });
      kap.addEventListener('drop', function (e) { var kol = e.target.closest && e.target.closest('[data-ugc-kol]'); if (!kol || !surulen) return; e.preventDefault(); kol.classList.remove('is-ust'); tasi(surulen, kol.getAttribute('data-ugc-kol')); });
      kap.addEventListener('keydown', function (e) {
        if (e.altKey && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
          var li = e.target.closest && e.target.closest('li[data-kod]'); if (!li) return;
          var i = SIRA.indexOf(li.getAttribute('data-kol')) + (e.key === 'ArrowRight' ? 1 : -1);
          if (i >= 0 && i < SIRA.length) { e.preventDefault(); tasi(li, SIRA[i]); }
          return;
        }
        if (e.defaultPrevented || (e.key !== 'Enter' && e.key !== ' ')) return;
        var k = e.target.closest && e.target.closest('li[data-kisi]');
        if (k) { e.preventDefault(); e.stopPropagation(); y.kisiAc(k.getAttribute('data-kisi')); }
      });
    }
  }

  // Menü rozeti için: bekleyen iş sayısı (talep, onay, teslim incelemesi, ödeme).
  function rozet(D) {
    if (!D || !Array.isArray(D.uj)) return 0;
    return isler(D).filter(function (x) { var k = kolonu(x.asama); return k === 'talep' || k === 'onay' || (k === 'inceleme' && x.asama === 'teslim') || k === 'odeme'; }).length;
  }

  window.MWP = window.MWP || { sayfalar: {} };
  window.MWP.sayfalar = window.MWP.sayfalar || {};
  window.MWP.sayfalar.ugc = { baslik: 'UGC işleri', ciz: ciz, rozet: rozet };
})();
