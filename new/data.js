const PROJECTS = [
    {
        "id": "clanx",
        "title": "ClanX",
        "year": "2024",
        "caption": "Candidate profiles for AI-powered hiring.",
        "tag": "Product Design",
        "cover": "covers/clanx-web.jpg",
        "external": "https://clanx.ai/",
        "study": true,
        "intro": [
            "Recruiters need the essential facts about a candidate without digging for them.",
            "Deep Profile, on the AI recruitment platform ClanX, starts from recruiter needs and shapes candidate data into an efficient workflow."
        ],
        "org": "Product Design"
    },
    {
        "id": "lectrix-ev",
        "title": "Lectrix EV",
        "year": "2024",
        "caption": "EV scooter app: battery and trip planning.",
        "tag": "Product Design",
        "cover": "covers/lectrix1-web.jpg",
        "external": "https://apps.apple.com/in/app/lectrix/id1637083917",
        "study": true,
        "intro": [
            "EV scooter riders ran into pain points such as battery management and trip planning.",
            "As a product designer on the Lectrix app, I built clearer workflows and dynamic interfaces around them."
        ],
        "org": "Product Design"
    },
    {
        "id": "lunaring",
        "title": "Luna Ring",
        "year": "2023",
        "caption": "App for a Red Dot-winning smart ring.",
        "tag": "Product Design",
        "cover": "covers/lunaring-web.jpg",
        "external": "https://www.lunazone.com/products/luna-smart-ring-gen-2",
        "study": true,
        "intro": [
            "Health data from a ring only helps if people can read it at a glance.",
            "At Noise, I worked on the visual language and key app screens for sleep, activity and readiness. The ring is a 2024 Red Dot winner."
        ],
        "org": "Noise"
    },
    {
        "id": "permanence-of-decay",
        "title": "Permanence of Decay",
        "year": "2026",
        "caption": "A digital archive of material decay.",
        "tag": "Creative Tech",
        "cover": "projects/permanence-of-decay/assets/IMG_0653-edited.jpg",
        "external": "https://parsons.edu/dt-2026/permanence-of-decay/",
        "study": true,
        "org": "Parsons"
    },
    {
        "id": "echoes-of-presence",
        "title": "Echoes of Presence",
        "year": "2024",
        "caption": "An installation in sound and light.",
        "tag": "Creative Tech",
        "cover": "covers/echoesofpresence-web.jpg",
        "external": "",
        "study": true,
        "org": "Creative Tech"
    },
    {
        "id": "unreasonablecube",
        "title": "Unreasonable Cube",
        "year": "2026",
        "caption": "Generative art cube, built at a hackathon.",
        "tag": "Creative Tech",
        "cover": "projects/unreasonablecube/unreasonablecube_Claude-web.jpg",
        "external": "https://devpost.com/software/team-18-unreasonable-cube/joins/i0cOIBWhoy-2Ny883ERCuA",
        "study": true,
        "org": "Hackathon"
    },
    {
        "id": "oneplus",
        "title": "OxygenOS 12",
        "year": "2021",
        "caption": "Work-Life Balance, on 16–20M phones.",
        "tag": "Product Design",
        "cover": "projects/oneplus/assets/2.png",
        "external": "https://www.oneplus.com/us/oxygenos12",
        "study": true,
        "intro": [
            "The first Work-Life Balance had distractions, a tricky setup and limited customisation.",
            "For OxygenOS 12, I worked on simplifying the flow and refining the design language so switching between work and life felt smoother. Process and iterations are confidential."
        ],
        "org": "OnePlus"
    },
    {
        "id": "viewbuds",
        "title": "Viewbuds",
        "year": "2024",
        "caption": "Companion app for wireless earbuds.",
        "tag": "Product Design",
        "cover": "covers/viewbuds-web.jpg",
        "external": "https://www.gonoise.com/products/noise-view-buds-truly-wireless-earbuds",
        "study": false,
        "org": "Product Design"
    },
    {
        "id": "bezapp",
        "title": "Bezapp",
        "year": "2021",
        "caption": "Event planning app design.",
        "tag": "Product Design",
        "cover": "covers/bezapp-web.jpg",
        "external": "https://www.behance.net/gallery/116765115/Events-Management-App-UIUX-Design",
        "study": false,
        "org": "Product Design"
    },
    {
        "id": "doodleforest",
        "title": "Doodle Forest",
        "year": "2025",
        "caption": "A generative forest made with code.",
        "tag": "Creative Tech",
        "cover": "covers/doodleforest.png",
        "external": "",
        "study": true,
        "org": "Creative Tech"
    },
    {
        "id": "gudz",
        "title": "Gudz",
        "year": "2021",
        "caption": "Logistics CMS and delivery redesign.",
        "tag": "Product Design",
        "cover": "covers/gudz.png",
        "external": "https://www.behance.net/gallery/186363817/Logistics-CMS-Delivery-App",
        "study": false,
        "org": "Product Design"
    }
];

const EXPERIMENTS = [
    {
        "title": "Loom",
        "description": "The AI-powered tool that instantly swaps everyday objects with perfectly lit movie props.",
        "category": "AI",
        "tools": "HTML, Python, Nanobanana API",
        "thumb": "assets/thumbs/playground20.jpg",
        "media": "assets/experiments/playground20.mp4"
    },
    {
        "title": "De//Faced",
        "description": "An interactive 3D self-portrait that uses conversational AI to generate custom sticker graffiti.",
        "category": "AI",
        "tools": "HTML, Python, Nanobanana API",
        "thumb": "assets/thumbs/playground21.jpg",
        "media": "assets/experiments/playground21.mp4"
    },
    {
        "title": "Data Experience",
        "description": "An interactive generative installation that translates real-time human movement into a dynamic silhouette composed of machine-predicted sketches.",
        "category": "AI",
        "tools": "HTML, Python, MediaPipe, JavaScript, Dataset",
        "thumb": "assets/thumbs/playground22.jpg",
        "media": "assets/experiments/playground22.mp4"
    },
    {
        "title": "Inkā Logo",
        "description": "An elephant symbol built on a golden spiral, with a rounded custom wordmark.",
        "category": "Branding",
        "tools": "",
        "thumb": "assets/thumbs/brand-inka.jpg",
        "media": "assets/experiments/brand-inka.mp4"
    },
    {
        "title": "Stalk Supplements Motif",
        "description": "Stems with the logo’s own weight and curves grow around the name and sprout its leaves.",
        "category": "Branding",
        "tools": "",
        "thumb": "assets/thumbs/brand-stalk.jpg",
        "media": "assets/experiments/brand-stalk.mp4"
    },
    {
        "title": "Clear Cocktail Logo",
        "description": "Two C’s, an eye and a cocktail glass in one symbol.",
        "category": "Branding",
        "tools": "",
        "thumb": "assets/thumbs/brand-clear.jpg",
        "media": "assets/experiments/brand-clear.mp4"
    },
    {
        "title": "Boolean Algebra",
        "description": "Algorithmic Geometry Study",
        "category": "Code",
        "tools": "Javascript",
        "thumb": "assets/thumbs/playground2.jpg",
        "media": "assets/experiments/playground2.mp4"
    },
    {
        "title": "Piece Together",
        "description": "Mixed Reality Puzzle Game for Apple Vision Pro",
        "category": "Mixed Reality",
        "tools": "Unity",
        "thumb": "assets/thumbs/playground19.jpg",
        "media": "assets/experiments/playground19.mp4"
    },
    {
        "title": "Metropolis",
        "description": "Generative Cityscape in P5JS",
        "category": "Code",
        "tools": "Javascript",
        "thumb": "assets/thumbs/playground5.jpg",
        "media": "assets/experiments/playground5.png"
    },
    {
        "title": "Genuary Without a Font",
        "description": "Generative Cityscape in P5JS",
        "category": "Code",
        "tools": "Javascript",
        "thumb": "assets/thumbs/playground1.jpg",
        "media": "assets/experiments/playground1.png"
    },
    {
        "title": "Fibonacci Sequence",
        "description": "Audio Reactive Golden Spiral in P5JS",
        "category": "Code",
        "tools": "Javascript",
        "thumb": "assets/thumbs/playground4.jpg",
        "media": "assets/experiments/playground4.mp4"
    },
    {
        "title": "Cheriyal Collection",
        "description": "Product Design for Cheriyal Handicrafts",
        "category": "Product",
        "tools": "",
        "thumb": "assets/thumbs/playground13.jpg",
        "media": "assets/experiments/playground13.mp4"
    },
    {
        "title": "SĀR Rise Collection",
        "description": "Furniture Design - Seating",
        "category": "Product",
        "tools": "",
        "thumb": "assets/thumbs/playground11.jpg",
        "media": "assets/experiments/playground11.mp4"
    },
    {
        "title": "ASCII Video Encoding",
        "description": "Python Video Encoding",
        "category": "Code",
        "tools": "Python",
        "thumb": "assets/thumbs/playground3.jpg",
        "media": "assets/experiments/playground3.mp4"
    },
    {
        "title": "Lowres",
        "description": "Audio Reactive Low Resolution in P5JS",
        "category": "Code",
        "tools": "Javascript",
        "thumb": "assets/thumbs/playground6.jpg",
        "media": "assets/experiments/playground6.mp4"
    },
    {
        "title": "Mamun Investment Onboarding",
        "description": "Motion Design and Animation",
        "category": "Motion",
        "tools": "",
        "thumb": "assets/thumbs/playground10.jpg",
        "media": "assets/experiments/playground10.mp4"
    },
    {
        "title": "Flux",
        "description": "Noise Field Visualization",
        "category": "Code",
        "tools": "Javascript",
        "thumb": "assets/thumbs/playground8.jpg",
        "media": "assets/experiments/playground8.png"
    },
    {
        "title": "Straight Outta Olympus",
        "description": "Brand and Graphic Design for College Fest",
        "category": "Branding",
        "tools": "",
        "thumb": "assets/thumbs/playground15.jpg",
        "media": "assets/experiments/playground15.mp4"
    },
    {
        "title": "Vaccine",
        "description": "Illustration for Covid-19 Awareness",
        "category": "Illustration",
        "tools": "",
        "thumb": "assets/thumbs/playground14.jpg",
        "media": "assets/experiments/playground14.mp4"
    },
    {
        "title": "Logo Exploration",
        "description": "Logo's for covid variants in various design styles",
        "category": "Branding",
        "tools": "",
        "thumb": "assets/thumbs/playground17.jpg",
        "media": "assets/experiments/playground17.mp4"
    },
    {
        "title": "Clear Cocktail",
        "description": "Packaging Design for a Beverage Brand",
        "category": "Branding",
        "tools": "",
        "thumb": "assets/thumbs/playground16.jpg",
        "media": "assets/experiments/playground16.mp4"
    },
    {
        "title": "Nothing Point",
        "description": "Fluid Simulation Concept",
        "category": "Code",
        "tools": "Javascript",
        "thumb": "assets/thumbs/playground7.jpg",
        "media": "assets/experiments/playground7.png"
    },
    {
        "title": "Bling Smart Accessories",
        "description": "Product Design for Smart Wearable Concept",
        "category": "Product",
        "tools": "",
        "thumb": "assets/thumbs/playground18.jpg",
        "media": "assets/experiments/playground18.mp4"
    },
    {
        "title": "Echo",
        "description": "Recursive Pattern Echo",
        "category": "Code",
        "tools": "Javascript",
        "thumb": "assets/thumbs/playground9.jpg",
        "media": "assets/experiments/playground9.png"
    }
];
