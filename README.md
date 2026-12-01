# Kâğıt kura

Kendi `package.json`, kilit dosyası, Next.js yapılandırması ve testleri olan bağımsız bir uygulama. Başka bir projeden kod veya stil almaz.

Node.js 22.18+ ve pnpm 10.33.2 gerekir.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Uygulama `http://localhost:3001` adresinde açılır. Metinleri Enter veya “Katla ve bırak” ile ekleyin; Shift + Enter yeni satır açar. “Çek” kâğıtları karıştırır ve seçileni havuzdan çıkarır. Sonuç ekranında kâğıt havuza geri konulabilir. Kâğıtlar yalnızca açık sayfanın belleğinde tutulur.

```sh
pnpm test
pnpm typecheck
pnpm build
pnpm start
```

Google Fonts veya başka bir dış servise bağlantı gerektirmez. Sistem yazı tiplerini kullanır.

## Dağıtım

Bu klasörü kendi Git deposuna ekleyip Vercel'de proje kökü olarak seçin. Next.js ön ayarı, `pnpm install --frozen-lockfile` ve `pnpm build` yeterlidir.
