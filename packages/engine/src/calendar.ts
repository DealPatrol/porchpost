import type { Business, CalendarItem, PostContent, Trade } from "./types.js";
import { defaultCta, isoDate, localHashtags, primaryService } from "./util.js";

export type Season = "winter" | "spring" | "summer" | "fall";

/** Northern-hemisphere meteorological seasons by month (0 = January). */
export function seasonForMonth(month: number): Season {
  if (month === 11 || month <= 1) return "winter";
  if (month <= 4) return "spring";
  if (month <= 7) return "summer";
  return "fall";
}

/** A filler-post template. {town} {state} {name} {service} are substituted. */
export interface PostTemplate {
  theme: string;
  headline: string;
  body: string;
  tags?: string[];
}

type TradeTemplates = Record<Season, PostTemplate[]> & { evergreen: PostTemplate[] };

export const TEMPLATES: Record<Trade, TradeTemplates> = {
  lawn: {
    spring: [
      { theme: "spring cleanup", headline: "Spring cleanup season in {town}", body: "Winter leaves behind matted grass, debris and thin spots. A spring cleanup, first mow and edging gets your {town} yard ready to green up fast.", tags: ["#SpringCleanup"] },
      { theme: "pre-emergent", headline: "Beat crabgrass before it starts", body: "The window for pre-emergent in {town} is when soil temps hit about 55°F. Miss it and you are pulling crabgrass all summer.", tags: ["#Crabgrass"] },
      { theme: "mulch", headline: "Fresh mulch, fresh start", body: "New mulch keeps weeds down, holds moisture and makes beds pop. Spring is the best time to refresh beds around {town}.", tags: ["#Mulch"] },
      { theme: "mowing height", headline: "Mowing tip for {town} lawns", body: "Keep the mower high this spring and never cut more than a third of the blade. Taller grass shades out weeds and roots deeper.", tags: ["#LawnTips"] },
    ],
    summer: [
      { theme: "watering", headline: "Watering tip for {town} summers", body: "Water deep and early (before 9am), about an inch a week. Short daily sprinkles grow shallow roots that burn out in the heat.", tags: ["#LawnTips"] },
      { theme: "heat stress", headline: "Brown patches? It might be heat stress", body: "Not every brown spot is dead grass. Heat stress, grubs and dull mower blades all look similar. We can tell the difference on a quick visit in {town}.", tags: ["#LawnHealth"] },
      { theme: "weekly mowing", headline: "Summer schedule openings in {town}", body: "Weekly mowing, edging and blowing so your weekends are yours again. {name} has a few spots open on our {town} routes.", tags: ["#LawnMowing"] },
      { theme: "grubs", headline: "Late-summer grub check", body: "Grass that peels up like carpet usually means grubs. Catching them now saves your lawn this fall.", tags: ["#Grubs"] },
    ],
    fall: [
      { theme: "aeration", headline: "Fall is aeration season in {town}", body: "Core aeration plus overseeding in early fall is the single best thing you can do for next year's lawn.", tags: ["#Aeration", "#Overseeding"] },
      { theme: "leaf cleanup", headline: "Leaves piling up?", body: "A thick layer of leaves smothers grass over winter. We'll clear yards and beds around {town} so your lawn can breathe.", tags: ["#LeafCleanup"] },
      { theme: "fertilizer", headline: "The most important feeding of the year", body: "A fall fertilizer application builds roots for winter and an early green-up in spring.", tags: ["#LawnCare"] },
      { theme: "last mow", headline: "Last mow of the season tips", body: "Drop the deck a notch for the final cut of the year to help prevent snow mold. Then it's time to winterize the mower.", tags: ["#LawnTips"] },
    ],
    winter: [
      { theme: "planning", headline: "Planning next season's lawn in {town}", body: "Winter is the time to plan: soil tests, bed redesigns and booking your spot on the spring schedule before it fills up.", tags: ["#LawnPlanning"] },
      { theme: "snow & ice", headline: "Go easy on the ice melt", body: "Rock salt near the lawn edge burns grass. Pet-safe, calcium-based melts are kinder to your yard come spring.", tags: ["#WinterTips"] },
      { theme: "dormant lawn", headline: "Stay off the frosty grass", body: "Walking on frozen grass breaks the blades and leaves brown footprints in spring. Your lawn is resting; let it.", tags: ["#LawnTips"] },
      { theme: "early booking", headline: "Spring spots are filling up", body: "Our {town} routes book up every March. Reserve your weekly mowing now and lock in this year's rate.", tags: ["#BookNow"] },
    ],
    evergreen: [
      { theme: "meet the crew", headline: "Meet the {name} crew", body: "Local people taking care of local yards. We live and work in {town} and treat every lawn like it's our own.", tags: ["#ShopLocal"] },
      { theme: "service spotlight", headline: "Spotlight: {service} in {town}", body: "Did you know {name} handles {service}? One call takes care of it, done right and on schedule.", tags: [] },
      { theme: "thank you", headline: "Thank you, {town}!", body: "Every referral and kind word keeps our small business going. Thank you for supporting {name}.", tags: ["#ThankYou"] },
    ],
  },
  hvac: {
    spring: [
      { theme: "AC tune-up", headline: "AC tune-up season in {town}", body: "Get your AC checked before the first heat wave. A spring tune-up catches weak capacitors and low refrigerant before they leave you sweating.", tags: ["#ACTuneUp"] },
      { theme: "filters", headline: "When did you last change your filter?", body: "A clogged filter makes your system work harder and run up your bill. Most {town} homes need a new one every 1-3 months.", tags: ["#HVACTips"] },
      { theme: "allergies", headline: "Allergy season and your indoor air", body: "Pollen gets inside. Better filtration and a clean system can make spring in {town} a lot easier to breathe.", tags: ["#IndoorAirQuality"] },
      { theme: "outdoor unit", headline: "Give your outdoor unit some room", body: "Clear 2 feet around the condenser: trim shrubs, rake leaves, hose off the fins (gently). Your AC will thank you.", tags: ["#HVACTips"] },
    ],
    summer: [
      { theme: "AC not cooling", headline: "AC blowing warm air?", body: "Check the thermostat setting and the breaker first. Still warm? Call us before a small problem becomes a big one. Same-day service around {town}.", tags: ["#ACRepair"] },
      { theme: "thermostat", headline: "The 78° rule", body: "Setting the thermostat to 78°F when you're home and higher when you're away can cut summer cooling costs noticeably.", tags: ["#EnergySaving"] },
      { theme: "frozen coil", headline: "Ice on your AC lines?", body: "A frozen coil usually means airflow or refrigerant problems. Turn the system off, let it thaw, and give {name} a call.", tags: ["#ACRepair"] },
      { theme: "heat wave", headline: "Heat wave prep for {town}", body: "Close blinds on sunny windows, run ceiling fans counter-clockwise and keep the filter fresh so your AC keeps up.", tags: ["#StayCool"] },
    ],
    fall: [
      { theme: "furnace tune-up", headline: "Furnace tune-up time in {town}", body: "Before the first cold snap, have your furnace inspected and cleaned. It's safer, more efficient and less likely to quit on the coldest night.", tags: ["#FurnaceTuneUp"] },
      { theme: "CO detectors", headline: "Test your carbon monoxide detectors", body: "Heating season means checking CO detectors. Fresh batteries today, peace of mind all winter.", tags: ["#HomeSafety"] },
      { theme: "first heat smell", headline: "That burning smell on the first cold day", body: "A little dust burning off is normal for the first run of the season. If it lingers or smells electrical, shut it off and call us.", tags: ["#HVACTips"] },
      { theme: "maintenance plan", headline: "Two tune-ups, one plan", body: "Our maintenance plan covers spring AC and fall furnace visits so you never have to remember. Ask {name} about it.", tags: ["#MaintenancePlan"] },
    ],
    winter: [
      { theme: "no heat", headline: "No heat? Check these first", body: "Thermostat batteries, the furnace switch and the filter cause a lot of no-heat calls. Still cold? We're on call around {town}.", tags: ["#FurnaceRepair"] },
      { theme: "frozen pipes", headline: "Keep the heat on when you travel", body: "Leaving town? Keep the thermostat at 55°F or higher to avoid frozen pipes.", tags: ["#WinterTips"] },
      { theme: "heat pump", headline: "Is your heat pump in defrost mode?", body: "Steam from the outdoor unit in winter is usually just defrost mode. Ice that won't clear is a reason to call.", tags: ["#HeatPump"] },
      { theme: "humidity", headline: "Dry winter air in {town}?", body: "Static shocks and dry skin mean low humidity. A whole-home humidifier makes winter more comfortable and can help you feel warmer at a lower setting.", tags: ["#IndoorAirQuality"] },
    ],
    evergreen: [
      { theme: "meet the techs", headline: "Meet the {name} team", body: "Licensed, local and on time. We keep {town} homes comfortable all year.", tags: ["#ShopLocal"] },
      { theme: "service spotlight", headline: "Spotlight: {service} in {town}", body: "Need {service}? {name} does it right the first time, with upfront pricing.", tags: [] },
      { theme: "thank you", headline: "Thank you, {town}!", body: "Your calls, referrals and reviews keep our trucks rolling. Thank you for choosing {name}.", tags: ["#ThankYou"] },
    ],
  },
  roofing: {
    spring: [
      { theme: "storm season", headline: "Spring storm season in {town}", body: "Hail and high winds can damage shingles without obvious leaks. A free inspection after a storm can save a big repair later.", tags: ["#StormDamage"] },
      { theme: "winter damage", headline: "Check for winter damage", body: "Ice and freeze-thaw cycles loosen flashing and lift shingles. Spring is the time for a quick roof check around {town}.", tags: ["#RoofInspection"] },
      { theme: "gutters", headline: "Clean gutters protect your roof", body: "Clogged gutters back water up under shingles and into fascia. Spring cleaning is cheap insurance.", tags: ["#Gutters"] },
      { theme: "insurance claims", headline: "Storm damage and insurance", body: "We document hail and wind damage with photos so your claim is clear. {name} has helped plenty of {town} homeowners through the process.", tags: ["#InsuranceClaim"] },
    ],
    summer: [
      { theme: "attic heat", headline: "Is your attic an oven?", body: "Poor attic ventilation cooks shingles from below and drives up AC bills. Proper intake and exhaust venting fixes both.", tags: ["#AtticVentilation"] },
      { theme: "replacement season", headline: "Roof replacement season in {town}", body: "Dry, warm weather is ideal for a full replacement. Most homes are done in a day or two.", tags: ["#RoofReplacement"] },
      { theme: "shingle colors", headline: "Picking a shingle color?", body: "Lighter shingles reflect more heat; darker ones hide streaks. We bring samples so you can see them against your home.", tags: ["#CurbAppeal"] },
      { theme: "algae streaks", headline: "Black streaks on your roof?", body: "Those streaks are usually algae, not dirt. Algae-resistant shingles and zinc strips keep them away.", tags: ["#RoofTips"] },
    ],
    fall: [
      { theme: "pre-winter inspection", headline: "Get your roof winter-ready", body: "Before snow and ice arrive, have loose shingles, flashing and boots checked. Small fixes now prevent leaks in January.", tags: ["#RoofInspection"] },
      { theme: "leaves & gutters", headline: "Leaves + gutters = trouble", body: "Fall leaves clog gutters fast, and clogged gutters lead to ice dams. Clean them after the leaves drop.", tags: ["#Gutters"] },
      { theme: "overhanging branches", headline: "Trim those branches", body: "Branches scraping the roof wear shingles and give critters a highway into the attic. Trim back before winter winds.", tags: ["#RoofTips"] },
      { theme: "financing", headline: "Replace your roof before winter", body: "There's still time to get a new roof on before the cold sets in around {town}. Ask {name} about scheduling.", tags: ["#NewRoof"] },
    ],
    winter: [
      { theme: "ice dams", headline: "Ice dams in {town}?", body: "Icicles along the gutters often mean ice dams, which push water under shingles. Insulation and ventilation are the long-term fix.", tags: ["#IceDams"] },
      { theme: "leak triage", headline: "Roof leak in the middle of winter?", body: "Put a bucket down, move valuables and call us. We do emergency tarping and repairs around {town} year-round.", tags: ["#RoofRepair"] },
      { theme: "snow load", headline: "Heavy snow on the roof", body: "Most roofs handle normal snow fine, but heavy wet snow plus ice adds up. Never climb up yourself; use a roof rake from the ground.", tags: ["#WinterTips"] },
      { theme: "planning", headline: "Plan your spring roof project now", body: "Winter is the best time to get estimates and pick materials so you're first on the schedule when the weather breaks.", tags: ["#RoofReplacement"] },
    ],
    evergreen: [
      { theme: "meet the crew", headline: "Meet the {name} crew", body: "Local roofers who show up, clean up and stand behind the work. Proudly serving {town}, {state}.", tags: ["#ShopLocal"] },
      { theme: "service spotlight", headline: "Spotlight: {service} in {town}", body: "From small repairs to full replacements, {name} handles {service} with care.", tags: [] },
      { theme: "thank you", headline: "Thank you, {town}!", body: "Thanks for trusting us with the roof over your head. Every referral means the world to {name}.", tags: ["#ThankYou"] },
    ],
  },
  cleaning: {
    spring: [
      { theme: "spring cleaning", headline: "Spring cleaning in {town}, done for you", body: "Baseboards, blinds, inside the fridge: the deep clean you keep putting off. Book a spring clean and enjoy your weekend instead.", tags: ["#SpringCleaning"] },
      { theme: "windows", headline: "Let the sunshine in", body: "Winter grime on windows and tracks dims the whole room. Spring is the perfect time for a window and sill detail.", tags: ["#CleanWindows"] },
      { theme: "allergy-friendly", headline: "Allergy-friendly cleaning", body: "HEPA vacuums and dusting from top to bottom keep pollen and dust down during allergy season in {town}.", tags: ["#AllergySeason"] },
      { theme: "declutter", headline: "Declutter tip of the week", body: "One drawer a day. Small wins add up, and a clutter-free home is faster (and cheaper) to clean.", tags: ["#CleaningTips"] },
    ],
    summer: [
      { theme: "move-out", headline: "Moving this summer?", body: "Move-in and move-out cleans that help you get your deposit back. {name} serves {town} and nearby.", tags: ["#MoveOutCleaning"] },
      { theme: "vacation prep", headline: "Come home to a clean house", body: "Schedule a clean while you're on vacation and walk back into a fresh, quiet home.", tags: ["#HomeSweetHome"] },
      { theme: "kitchen", headline: "Summer kitchen reset", body: "Grilling season means greasy range hoods and sticky counters. A kitchen deep clean brings it back to new.", tags: ["#KitchenCleaning"] },
      { theme: "recurring", headline: "Recurring cleans = summer weekends back", body: "Weekly or biweekly visits so you spend summer at the lake, not scrubbing the tub. A few {town} openings left.", tags: ["#HouseCleaning"] },
    ],
    fall: [
      { theme: "holiday prep", headline: "Hosting the holidays?", body: "Book your pre-holiday deep clean early. {town} calendars fill up fast in November and December.", tags: ["#HolidayPrep"] },
      { theme: "back to school", headline: "Back-to-school reset", body: "Mudroom, entryway and kid zones get a workout this time of year. A deep clean resets the house for fall.", tags: ["#BackToSchool"] },
      { theme: "carpets", headline: "Fall floor refresh", body: "Before the muddy season starts, refresh carpets and floors so you're starting from clean.", tags: ["#CarpetCleaning"] },
      { theme: "gift", headline: "Give the gift of a clean home", body: "Gift cards from {name} are the present every busy parent in {town} actually wants.", tags: ["#GiftIdea"] },
    ],
    winter: [
      { theme: "after the holidays", headline: "Post-holiday cleanup", body: "Glitter, pine needles and party aftermath? Let us handle the reset so you can rest.", tags: ["#HolidayCleanup"] },
      { theme: "cold & flu", headline: "Cold and flu season cleaning", body: "We disinfect high-touch spots like doorknobs, switches, remotes and faucets to help keep your household healthier.", tags: ["#HealthyHome"] },
      { theme: "salt & slush", headline: "Winter floors take a beating", body: "Salt and slush stain entryways and wood floors. Regular cleaning and good mats keep floors looking new.", tags: ["#CleaningTips"] },
      { theme: "new year", headline: "New year, clean home", body: "Start the year with a deep clean and a recurring schedule you won't have to think about. {name} has openings in {town}.", tags: ["#NewYear"] },
    ],
    evergreen: [
      { theme: "meet the team", headline: "Meet the {name} team", body: "Trusted, background-checked and local to {town}. We treat your home like our own.", tags: ["#ShopLocal"] },
      { theme: "service spotlight", headline: "Spotlight: {service} in {town}", body: "Did you know {name} offers {service}? Same great team, same attention to detail.", tags: [] },
      { theme: "thank you", headline: "Thank you, {town}!", body: "Your referrals and reviews keep our small team busy. Thank you for choosing {name}.", tags: ["#ThankYou"] },
    ],
  },
};

function fill(template: string, business: Business, service: string): string {
  return template
    .replace(/\{town\}/g, business.town)
    .replace(/\{state\}/g, business.state)
    .replace(/\{name\}/g, business.name)
    .replace(/\{service\}/g, service);
}

/** Renders one template for a business. */
export function renderTemplate(template: PostTemplate, business: Business, service = primaryService(business)): PostContent {
  return {
    headline: fill(template.headline, business, service),
    body: fill(template.body, business, service),
    hashtags: localHashtags(business, template.tags ?? []),
    cta: defaultCta(business),
  };
}

function dayOfYear(d: Date): number {
  return Math.floor((d.getTime() - Date.UTC(d.getUTCFullYear(), 0, 1)) / 86_400_000);
}

/**
 * Seven days of seasonal filler posts starting at `startDate` (UTC dates).
 * Each week uses the season's 4 templates plus 3 evergreen ones, rotated so
 * consecutive weeks start on different themes.
 */
export function weeklyCalendar(business: Business, startDate: Date | string = new Date()): CalendarItem[] {
  const start = typeof startDate === "string" ? new Date(`${startDate.slice(0, 10)}T00:00:00Z`) : startDate;
  if (Number.isNaN(start.getTime())) throw new Error(`Invalid start date: ${String(startDate)}`);
  const base = Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate());
  const templates = TEMPLATES[business.trade];
  if (!templates) throw new Error(`Unknown trade: ${String(business.trade)}`);
  const week = Math.floor(dayOfYear(new Date(base)) / 7);
  const services = business.services.length ? business.services : [primaryService(business)];

  const items: CalendarItem[] = [];
  for (let i = 0; i < 7; i++) {
    const day = new Date(base + i * 86_400_000);
    const pool = [...templates[seasonForMonth(day.getUTCMonth())], ...templates.evergreen];
    const template = pool[(i + week) % pool.length]!;
    const service = services[(week + i) % services.length]!;
    items.push({ date: isoDate(day), theme: template.theme, content: renderTemplate(template, business, service) });
  }
  return items;
}
