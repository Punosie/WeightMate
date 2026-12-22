export const SITE = "https://weightmate.vercel.app";

export const FAQ = [
  ["Can my family see my weight?", "Only if you choose to share it. Each group sees one of three things: that you checked in, your progress as a percentage, or your weight. Progress is the default, and you can change it for each group at any time."],
  ["Why does the trend differ from my scale?", "Your weight moves up and down every day with water, salt and sleep. The trend follows the direction across many days, so one odd morning barely moves it."],
  ["What happens if I miss a day?", "Nothing breaks. A week counts once you have checked in on three days, whichever they are."],
  ["Is WeightMate free?", "Yes. There is no paid plan and there are no ads."],
  ["What do I need to join?", "A Google account, and you need to be 18 or older. We never show your Google photo. You pick one of ten characters or use your initials."],
  ["Can I take my data with me?", "Yes. Export your weights as a CSV file, download everything we store, or delete your account from the You page."],
];

const KEYWORDS = ["weight tracker", "family weight tracker", "weight tracker with friends", "weight loss accountability", "group weight goal", "weight trend app", "free weight tracker", "private weight tracker"];

const PAGES = {
  "/": {
    title: "WeightMate: the weight tracker you share with family and friends",
    description: "Check in, see your real trend and reach a goal together with family and friends. You choose what each group sees. Free, with no ads.",
    keywords: KEYWORDS, image: "/og/home.png",
  },
  "/privacy": { title: "Privacy policy | WeightMate", description: "What WeightMate stores, who can see it, and how to download or delete it.", image: "/og/home.png" },
  "/terms": { title: "Terms of use | WeightMate", description: "The short rules for using WeightMate, including who it is for and what it is not.", image: "/og/home.png" },
  "/demo": { title: "Try the WeightMate demo, no account needed", description: "Click through WeightMate with sample people: check in, look at the trend and cheer on a family group. Nothing is saved.", keywords: KEYWORDS, image: "/og/home.png" },
  "/app": { title: "WeightMate", description: "Your check-ins, trend and groups.", image: "/og/home.png", noindex: true },
  "/join": { title: "You're invited to a WeightMate group", description: "Join your family or friends on WeightMate. You choose what they can see.", image: "/og/join.png", noindex: true },
  "/404": { title: "Page not found | WeightMate", description: "This page does not exist.", image: "/og/home.png", noindex: true },
};
export const PATHS = Object.keys(PAGES);

const graph = (path) => (path !== "/" ? [] : [
  { "@type": "WebSite", "@id": `${SITE}/#website`, url: SITE, name: "WeightMate", inLanguage: "en" },
  { "@type": "WebApplication", "@id": `${SITE}/#app`, name: "WeightMate", url: SITE, description: PAGES["/"].description, applicationCategory: "HealthApplication", operatingSystem: "Any", browserRequirements: "Requires JavaScript", image: `${SITE}/og/home.png`, offers: { "@type": "Offer", price: "0", priceCurrency: "INR" } },
  { "@type": "FAQPage", "@id": `${SITE}/#faq`, mainEntity: FAQ.map(([name, text]) => ({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text } })) },
]);

export const pageMeta = (path) => ({ path, ...(PAGES[path] ?? PAGES["/404"]), graph: graph(path) });
