// Preview catalog for the Awin integration.
// These are publicly advertised retailer offers used to preview Pricely's multi-merchant UI.
// They are NOT fetched from an authenticated Awin feed and intentionally have no purchase links.
// Replace this dataset with approved Awin product-feed records once the Publisher account is connected.
const offers = [
  { id:"awin-unieuro-tcl-75q7c", title:'TCL T6C QLED 4K Smart TV 75" 75T6C', price:599, oldPrice:999, discount:40, currency:"EUR", image:"", merchant:"Unieuro", merchantUrl:null, category:"Elettronica", source:"Awin · anteprima pubblica", sourceMode:"awin-preview", updatedAt:"2026-12-27" },
  { id:"awin-unieuro-samsung-a27", title:"Samsung Galaxy A27 5G", price:269.90, oldPrice:389.90, discount:31, currency:"EUR", image:"", merchant:"Unieuro", merchantUrl:null, category:"Elettronica", source:"Awin · anteprima pubblica", sourceMode:"awin-preview", updatedAt:"2026-12-27" },
  { id:"awin-unieuro-samsung-oled65", title:'Samsung OLED AI TV 65" QE65S90HAEXZT 4K', price:1599, oldPrice:2599, discount:38, currency:"EUR", image:"", merchant:"Unieuro", merchantUrl:null, category:"Elettronica", source:"Awin · anteprima pubblica", sourceMode:"awin-preview", updatedAt:"2026-12-27" },
  { id:"awin-unieuro-bosch-dryer", title:"Bosch Serie 4 WTH85218II asciugatrice a pompa di calore", price:479.90, oldPrice:929, discount:48, currency:"EUR", image:"", merchant:"Unieuro", merchantUrl:null, category:"Casa e cucina", source:"Awin · anteprima pubblica", sourceMode:"awin-preview", updatedAt:"2026-12-27" },
  { id:"awin-unieuro-philips-airfryer", title:"Philips Serie 2000 NA231/00 Airfryer 6,2 L", price:89.99, oldPrice:119.99, discount:25, currency:"EUR", image:"", merchant:"Unieuro", merchantUrl:null, category:"Casa e cucina", source:"Awin · anteprima pubblica", sourceMode:"awin-preview", updatedAt:"2026-12-27" },
  { id:"awin-unieuro-delonghi-rivelia", title:"DeLonghi Rivelia Start Onyx Black EXAM420.55.BXL", price:549, oldPrice:649.90, discount:16, currency:"EUR", image:"", merchant:"Unieuro", merchantUrl:null, category:"Casa e cucina", source:"Awin · anteprima pubblica", sourceMode:"awin-preview", updatedAt:"2026-12-27" },
  { id:"awin-decathlon-adidas-deportivo", title:"Adidas Scarpe da calcio Deportivo III Flexible Ground", price:22.50, oldPrice:45, discount:50, currency:"EUR", image:"", merchant:"Decathlon", merchantUrl:null, category:"Sport e tempo libero", source:"Awin · anteprima pubblica", sourceMode:"awin-preview", updatedAt:"2026-12-27" },
  { id:"awin-decathlon-quechua-fleece", title:"Quechua Maglione in pile montagna uomo NH100", price:9.99, oldPrice:19.99, discount:50, currency:"EUR", image:"", merchant:"Decathlon", merchantUrl:null, category:"Sport e tempo libero", source:"Awin · anteprima pubblica", sourceMode:"awin-preview", updatedAt:"2026-12-27" },
  { id:"awin-decathlon-rockrider-helmet", title:"Rockrider Casco MTB EXPL 500 all seasons", price:29.99, oldPrice:49.99, discount:40, currency:"EUR", image:"", merchant:"Decathlon", merchantUrl:null, category:"Sport e tempo libero", source:"Awin · anteprima pubblica", sourceMode:"awin-preview", updatedAt:"2026-12-27" }
];

export default function handler(req, res) {
  res.setHeader("Cache-Control", "public, max-age=900, s-maxage=900, stale-while-revalidate=900");
  return res.status(200).json({
    offers,
    sourceMode: "awin-public-preview",
    configured: false,
    message: "Anteprima basata su offerte pubbliche dei negozi. Feed Awin e link affiliati non ancora collegati.",
    updatedAt: new Date().toISOString()
  });
}
