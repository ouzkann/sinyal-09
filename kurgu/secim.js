// Kurgu seçimi: TEK YER. Varsayılan 'ilk_gece' (bugünkü oyun; data/scenario.js). ?kurgu=motor_test görsel/motor denemesi için
// küçük, puanlamasız bir paketi açar (kurgu/motor_test/). Bu dosya ve kurgu/ klasörü yayın paketine girmez (tools/build.py PAKET_DISI).
(function (S9) {
  'use strict';
  const q = /[?&]kurgu=([\w]+)/.exec(location.search);
  S9.KURGU = q ? q[1] : 'ilk_gece';
  if (S9.KURGU === 'motor_test') {
    // Load in order without document.write: async=false keeps execution order for dynamically added scripts.
    ['kurgu/motor_test/data/veri.js', 'kurgu/motor_test/view/motor_test.js'].forEach(function (src) {
      var el = document.createElement('script');
      el.src = src; el.async = false;
      (document.head || document.documentElement).appendChild(el);
    });
  }
})(window.S9 = window.S9 || {});
