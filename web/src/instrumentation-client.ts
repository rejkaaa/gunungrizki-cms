const THEME_STORAGE_KEY = "rz-theme";

try {
  const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
  if (savedTheme === "light" || savedTheme === "dark") {
    document.documentElement.dataset.theme = savedTheme;
  }
} catch {
  // Tema sistem tetap digunakan bila penyimpanan browser tidak tersedia.
}
