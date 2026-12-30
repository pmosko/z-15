// Zwykły skrypt w <head>: motyw jest ustawiony, zanim przeglądarka narysuje stronę.
try { var t = localStorage.getItem('z15.theme'); if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t; } catch (e) { /* pamięć zablokowana */ }
