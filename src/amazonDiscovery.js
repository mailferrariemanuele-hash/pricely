// Editorial Amazon catalogue searches. No price, availability, photo or saving claim.
// Known models from Amazon listings, recent Telegram signals, or the connected Awin catalogue.
// Search URLs are intentionally
// not presented as direct ASIN links unless an exact ASIN was observed in the public signals.
export const AMAZON_DISCOVERY = {
  "Moda": [["Helly Hansen Dubliner — giacca uomo","Helly Hansen Dubliner Jacket uomo","B01EOX0B7U"],["Wrangler Texas — jeans uomo Stonewash","Wrangler Texas Stonewash jeans uomo","B06X1BHYQR"],["TACVASEN — giacca invernale uomo","TACVASEN giacca invernale uomo nero","B07Z8Y4PLQ"]],
  "Bellezza e cura persona": [["Babystar Shampoo Delicato 500 ml","Babystar Shampoo Delicato 500 ml"],["Babystar Crema Idratante 300 ml","Babystar Crema Idratante 300 ml"],["Neutrogena Crema Mani Idratante e Profumata 75 ml","Neutrogena crema mani idratante profumata 75 ml"]],
  "Elettronica": [
    [
      "Samsung Smart TV 27″ UE27F6000FUXZT",
      "Samsung UE27F6000FUXZT"
    ],
    [
      "Samsung The Frame LS03HE 43″",
      "Samsung The Frame LS03HE 43"
    ],
    [
      "Auricolari Bluetooth Csasan IPX7",
      "Csasan auricolari Bluetooth 5.3 IPX7 40 ore"
    ]
  ],
  "Casa e cucina": [
    [
      "Philips Airfryer Serie 3000 a doppio cestello, 9 L",
      "Philips Airfryer Serie 3000 doppio cestello 9L"
    ],
    [
      "Ninja MAX PRO AF180EUWH, 6,2 L",
      "Ninja AF180EUWH"
    ],
    [
      "Cecotec Scoba 3000 Station",
      "Cecotec Scoba 3000 Station"
    ]
  ],
  "Informatica": [
    [
      "Samsung SSD T7 Shield",
      "Samsung SSD T7 Shield"
    ],
    [
      "Logitech MK470 Slim Wireless",
      "Logitech MK470 Slim Wireless tastiera mouse"
    ],
    [
      "Logitech MK295 Silent",
      "Logitech MK295 Silent tastiera mouse"
    ]
  ],
  "Sport e tempo libero": [
    [
      "Deuter Guide 24 — zaino",
      "Deuter Guide 24 zaino"
    ],
    [
      "CamelBak Podium Chill — borraccia",
      "CamelBak Podium Chill"
    ],
    [
      "RYTMAT — tappetino fitness 200 × 130 cm",
      "RYTMAT tappetino fitness 200 130 15mm"
    ]
  ],
  "Giochi e giocattoli": [
    [
      "Helvetiq Kawaii",
      "Helvetiq Kawaii gioco"
    ],
    [
      "Asmodee Marvel Champions LCG",
      "Asmodee Marvel Champions LCG"
    ],
    [
      "Una notte d'inganni",
      "Una notte d'inganni gioco"
    ]
  ],
  "Auto e moto": [
    [
      "Garmin Dash Cam Mini 3",
      "Garmin Dash Cam Mini 3"
    ],
    [
      "Garmin Dash Cam X210",
      "Garmin Dash Cam X210"
    ],
    [
      "AINOPE — supporto smartphone per auto",
      "AINOPE porta cellulare auto presa aria"
    ]
  ],
  "Altre occasioni": [
    [
      "GORESE — organizer da scrivania nero",
      "GORESE organizer scrivania pelle PU nero"
    ],
    [
      "Amazon Basics — cassetta portavalori a forma di libro",
      "Amazon Basics cassetta portavalori forma libro"
    ],
    [
      "STYLIO — cartella portadocumenti A4",
      "STYLIO cartella conferenze A4 cerniera"
    ]
  ]
};
export function amazonDiscoveryLink(query,tag){return "https://www.amazon.it/s?k="+encodeURIComponent(query)+"&tag="+encodeURIComponent(tag)}
