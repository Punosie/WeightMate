import { PublicFooter, PublicHeader } from "../components/Public.jsx";

const ISSUES = "https://github.com/Punosie/WeightMate/issues";

function Page({ title, intro, sections }) {
  return (
    <>
      <div className="on-colour bg-butter"><PublicHeader /><div className="page pt-8 pb-12"><h1 className="text-[clamp(2.6rem,8vw,5.5rem)]">{title}</h1><p className="mt-5 max-w-2xl text-lg">{intro}</p></div></div>
      <main id="main" className="page grid max-w-3xl gap-9 py-14">{sections.map(([heading, ...body]) => <section key={heading}><h2 className="mb-3 text-2xl">{heading}</h2>{body.map((p, i) => <p key={i} className="mb-3 last:mb-0">{p}</p>)}</section>)}<p className="text-muted">Last changed on 23 December 2026.</p></main>
      <PublicFooter />
    </>
  );
}
const Contact = () => <>Open an issue on <a className="font-semibold underline underline-offset-4" href={ISSUES}>GitHub</a>. Issues are public, so leave out your weight and other private details.</>;

export const Privacy = () => <Page title="Privacy" intro="Your weight is personal. We store what the app needs to work, and we don't sell or advertise with it." sections={[
  ["What we store", "From Google: your account ID and email address. Your Google name fills in the name field once, and you can change it. We don't use your photo.", "From you: name, avatar, year of birth, height, units, goal, weights and notes. In groups: your membership, sharing choice, check-ins, milestones and cheers. If you invite someone by email, we keep that address until the invite is used or expires."],
  ["Who can see it", "Nobody sees your weights until you share them with a group. For each group you choose between check-ins only, progress or weight. Everyone in a group sees your name and avatar. Notes, height, year of birth and email are never shown to a group."],
  ["Where it is kept", "Google Firebase handles sign-in and stores the data in Singapore. Render runs our server and Vercel delivers the website. They process technical data such as IP addresses to do so."],
  ["On your device", "The app keeps your sign-in, your theme and a copy of your latest data so it opens quickly. Signing out removes the copy of your data. There are no advertising or analytics cookies."],
  ["Your choices", "On the You page you can correct your details, download everything we store, and delete your account. Deleting removes your profile, weights, group memberships and activity straight away."],
  ["Questions", <Contact key="c" />],
]} />;

export const Terms = () => <Page title="Terms" intro="A few plain rules for using WeightMate." sections={[
  ["Who it is for", "You need to be 18 or older and have your own Google account."],
  ["Not medical advice", "WeightMate records numbers and shows a trend. It does not diagnose or treat anything. Talk to a doctor before changing your weight if you are pregnant, unwell, or have or had an eating disorder."],
  ["Be a good mate", "Only invite people who would want to be invited. Don't use groups to shame, pressure or harass anyone. Don't share what you see in a group outside it."],
  ["Your data", "What you enter is yours. You give us permission to store it and show it to the groups you choose, only to run the app."],
  ["The service", "WeightMate is free and offered as it is. It can be slow, change or stop, so export your data now and then. As far as the law allows, we are not liable for losses from using it."],
  ["Questions", <Contact key="c" />],
]} />;
