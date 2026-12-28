// The example Insight and the example Snapshot behind it: a made-up listed company. The outside facts under "hill" are real, with their sources.
// This is also the shape of data that report.js draws.
// src: numbers (or ids) of entries in sources. tom: the eleven dimensions in order, 0 for today means it cannot be judged.
const EXAMPLE_REPORT = {
 example: true,
 basis: "published",
 company: "Example Engineering plc",
 strap: "Precision components and aftermarket service",
 date: "27 December 2026",
 headline: "Strong in service. The test is putting investment behind it.",
 summary: "Sales are up and profit is down. Read as one business, that looks like a cost problem. Read by division, it is something else: service now earns three quarters of divisional profit, while most capital spending, and three of the group’s four published priorities, still go to components.",
 summarySrc: [1, 3],
 good: [
  { value: "18.8%", text: "service margin, up from 16.7%, while its sales grew by 40% in three years", src: 1 },
  { value: "75%", text: "of divisional profit now comes from service", src: 1 },
  { value: "9 of 10", text: "largest customers have stayed for more than five years", src: 1 }
 ],
 bad: [
  { value: "13%", text: "of capital spending goes to service. The rest goes to components", src: [1, 3] },
  { value: "2.7%", text: "components margin, down from 12.0%, although its sales grew", src: 1 },
  { value: "£8.2m", text: "more cash tied up in stock and unpaid invoices in three years", src: 1 }
 ],
 stake: "Keeping today’s margin would only stop the slide. Three years ago the group kept 11p of each £1 it sold. It now keeps 5.5p.",
 called: "group",
 gains: [
  { title: "Money to invest", text: "Service growth paid for from profit, not from borrowing." },
  { title: "Steadier results", text: "More income from yearly contracts, less from one-off orders." },
  { title: "Cash that stays", text: "Growth that no longer ties up 62p of each extra £1 of sales.", src: 1 }
 ],
 brief: {
  model: "Strong with customers and in governance. Furthest to go in strategy, where one clear answer would guide the rest.",
  hill: "AI, dearer metal, new employment law, too few engineers, and the cost of energy and borrowing.",
  numbers: "Sales rose by 19% in three years, while operating profit fell by 41% and net cash became net debt.",
  areas: "Market position is strong. Operations and innovation are stretched.",
  path: "Sales keep growing, but costs grow faster. Three more years like the last three would use up the profit."
 },
 tomTitle: "The widest gap is strategy",
 tomIntro: "TOM+ describes how an organisation has to work to deliver its strategy. This is a first view across its eleven dimensions, based on limited public information, against what a service-led group would need.",
 tom: [
  { today: 2, needed: 5, change: "One stated answer: what kind of group" },
  { today: 2, needed: 4, change: "Service moves from support to lead division" },
  { today: 2, needed: 4, change: "Planning starts with the customer’s machine" },
  { today: 3, needed: 4, change: "Field engineers become the scarce skill" },
  { today: 2, needed: 4, change: "One record of every machine supplied" },
  { today: 4, needed: 4, change: "Already sound" },
  { today: 0, needed: 4, change: "Cannot be judged from outside" },
  { today: 4, needed: 5, change: "From quick repair to no breakdown" },
  { today: 3, needed: 4, change: "Prices follow value and cost" },
  { today: 3, needed: 4, change: "Service income covers central costs" },
  { today: 2, needed: 4, change: "A budget and an owner for remote service" }
 ],
 tomClose: "Until the group says what it is, structure, skills and systems will keep following components, because that is what they were built for.",
 driversTitle: "One division’s lost margin outweighs everything the group has gained",
 driversIntro: "Five things explain most of what has happened since FY23. The first matters most.",
 drivers: [
  { title: "Components is priced for a cost base that has gone", detail: "It sold £5.8m more and earned £4.7m less, which suggests new work was taken on at too low a price.", value: "2.7%", unit: "margin, from 12.0%", src: 1 },
  { title: "Overheads have outgrown the business", detail: "They rose by £3.5m in three years, while gross profit rose by £0.3m.", value: "+£3.5m", unit: "since FY23", src: 1 },
  { title: "Growth is using up cash", detail: "Each extra £1 of sales has tied up about 62p in stock and unpaid invoices.", value: "£8.2m", unit: "more tied up", src: 1 },
  {
   title: "Money still follows the old business",
   detail: "Components earns a quarter of divisional profit and receives most of the investment.",
   value: "87%",
   unit: "of capital spending",
   src: [1, 3]
  },
  { title: "Service has been hiding the problem", detail: "Without its growth, operating profit would now be about £2.8m, not £4.6m.", value: "+£1.8m", unit: "from service", src: 1 }
 ],
 not: { title: "What it is not, yet", text: "The market has not caused this. Sales grew every year to FY26, and the first fall, of 3.8%, came only in the latest half year. All five are inside the group’s control. What comes next may not be.", src: 2 },
 hillIntro: "Most organisations look hard at themselves and less often at what is heading towards them. These five are the most likely to reach this group. Two of them start on 1 January 2027.",
 hill: [
  { title: "AI and automation", when: "Already here", happening: "Only 2% of UK manufacturers have AI widely embedded, and 18% have not started.", meaning: "Software that predicts a breakdown could turn repair into a yearly contract. If a rival offers it first, the group’s best division is the one at risk.", plans: "Not mentioned", src: 6 },
  {
   title: "Dearer metal",
   when: "1 January 2027",
   happening: "A carbon charge begins on imported steel and aluminium, with EU goods due to be exempt. Since July, steel above the tariff-free quotas has paid 50%.",
   meaning: "Components keeps 2.7p of each £1 it sells. A small rise in metal costs that cannot be passed on could remove that.",
   plans: "Not mentioned",
   src: [7, 8]
  },
  { title: "New employment law", when: "1 January 2027", happening: "Protection from unfair dismissal starts after six months, not two years, and the limit on compensation goes.", meaning: "Mistakes in hiring, or in any reshaping of components, could cost far more. That matters when 19% of staff leave in a year.", plans: "Not mentioned", src: 9 },
  {
   title: "Too few engineers, and nowhere to live",
   when: "Building for years",
   happening: "UK manufacturing has 48,000 unfilled jobs, and engineering apprenticeship starts are 40% lower than a decade ago. In London, 77% of large firms say housing costs harm recruitment.",
   meaning: "Growth in service depends on field engineers. Where they can afford to live may decide where service can grow.",
   plans: "Mentioned briefly",
   src: [10, 11]
  },
  { title: "Conflict, energy and interest rates", when: "Now, into 2027", happening: "The Middle East conflict is unresolved. The Bank of England held its rate at 4% in December by five votes to four, and expects inflation to peak at about 4% in mid-2027.", meaning: "The group has moved from net cash to net debt just as borrowing could cost more, and its food and energy customers face the same bills.", plans: "Covered", src: 12 }
 ],
 numbersTitle: "More sales, less profit, and less cash",
 numbersIntro: "In three years the group added £13.3m of sales and £0.3m of gross profit, while overheads rose by £3.5m. Behind those totals, the two divisions are moving in opposite directions.",
 figures: {
  years: ["FY23", "FY24", "FY25", "FY26"],
  sales: [71000000, 78500000, 82100000, 84300000],
  profit: [7800000, 7500000, 6200000, 4600000],
  tied: [11900000, 14200000, 17200000, 20100000],
  net: [6100000, 4000000, 900000, -2300000],
  profitName: "operating profit",
  src: 1,
  sharesSrc: [1, 3],
  salesNote: "Sales, years to 31 March",
  profitNote: "Operating profit, before one-off items",
  divisionsNote: "Divisional profit, before central costs of £1.6m in FY23 and £1.9m in FY26",
  titles: { sales: "Sales have grown every year", profit: "Operating profit has fallen every year", divisions: "Service has overtaken components", shares: "Money is not following the profit", tied: "Growth is tying up cash", net: "So net cash has become net debt" },
  divisions: [
   {
    name: "Components",
    sales: 58200000,
    profit: [6300000, 1600000],
    capital: 2700000
   },
   {
    name: "Service",
    sales: 26100000,
    profit: [3100000, 4900000],
    capital: 400000
   }
  ],
  latest: "In the latest half year, sales fell by 3.8% and operating profit fell to £1.7m from £2.5m.",
  latestSrc: 2
 },
 areasTitle: "A strong name, carrying a stretched operation",
 areas: [
  {
   level: 4,
   evidence: "High",
   text: "Long customer relationships and approved status in food, energy and rail. The group’s own story still leads with machining.",
   src: [1, 5]
  },
  {
   level: 3,
   evidence: "Medium",
   text: "Service grows steadily. Components sells more and earns less, which suggests prices have not kept up with costs.",
   src: [1]
  },
  {
   level: 2,
   evidence: "Medium",
   text: "Stock and unpaid invoices have outgrown sales. One of three sites reports rescheduled deliveries.",
   src: [1]
  },
  {
   level: 3,
   evidence: "High",
   text: "Clear reporting and modest debt. Overheads have grown faster than gross profit.",
   src: [1]
  },
  {
   level: 3,
   evidence: "Low",
   text: "Staff turnover rose from 14% to 19%. No director’s published biography shows a service background.",
   src: [1, 4]
  },
  {
   level: 2,
   evidence: "Medium",
   text: "Research and development is 1.1% of sales, with no published target for remote service.",
   src: [1, 3]
  }
 ],
 connects: "Customers trust the group and pay well for service, but plant, people and priorities are still arranged around volume in components. The business has outgrown the model it was built on. That is a different problem from poor performance, and it needs a different answer.",
 path: [
  { title: "Profit slips again", detail: "Growth in components adds work and stock, but little profit." },
  { title: "Choices narrow", detail: "Borrowing rises. Lenders and shareholders begin to ask for a plan." },
  { title: "Service pays for everything", detail: "The best division has gone three years without the investment it earned." }
 ],
 levers: [
  ["£0.8m", "a year", "One point of gross margin", "Each percentage point recovered on £84.3m of sales. The group has lost 4.5 points since FY23."],
  ["£6.0m", "once", "Working capital back at its FY23 level", "It was 16.8% of sales and is now 23.8%. The difference is cash that could fund the next stage."],
  ["£0.9m", "a year", "Another £5m of service sales", "At today’s 18.8% divisional margin. Components would need about £34m of new sales to earn the same."]
 ],
 answersTitle: "Put the group behind the part that earns",
 answers: [
  { title: "Make service the lead division", why: "It earns 75% of divisional profit and receives 13% of capital spending.", src: [1, 3], cost: "The best division goes three more years without the investment it earned.", value: "+£1.8m", unit: "profit added by service since FY23" },
  { title: "Reprice components, or stop selling it", why: "It sold £5.8m more and earned £4.7m less, which suggests work was taken on at too low a price.", src: 1, cost: "Every new order adds work and stock, but little profit.", value: "£4.7m", unit: "less profit from components" },
  { title: "Bring overheads back in line with the business", why: "They rose by £3.5m in three years while gross profit rose by £0.3m.", src: 1, cost: "Overheads keep taking what service adds.", value: "£3.5m", unit: "more in overheads since FY23" },
  { title: "Release the cash held in stock and unpaid invoices", why: "Each extra £1 of sales has tied up about 62p.", src: 1, cost: "Growth has to be paid for with borrowing.", value: "£6.0m", unit: "once, at the FY23 level" }
 ],
 social: "A group that invests in service needs more field engineers, which means skilled jobs and training places near its customers. Public buyers often score bidders on jobs and skills, so being able to show them could help the group win contracts.",
 sources: [
  { text: "Annual report and accounts, year to 31 March 2026, with comparatives from the 2023 to 2025 reports" },
  { text: "Half-year results, six months to 30 September 2026, published November 2026" },
  { text: "Capital markets presentation, September 2026" },
  { text: "Stock exchange announcement of board change, October 2026, and published director biographies" },
  { text: "Company website, read December 2026" },
  { text: "Make UK, AI, Skills and the Future of the UK Manufacturing Sector, 2026" },
  { text: "HM Government, carbon border adjustment mechanism, and British Stainless Steel Association factsheet, November 2026" },
  { text: "UK Parliament, written statement on steel, March 2026" },
  { text: "Employment Rights Act 2025, changes in force 1 January 2027" },
  { text: "Make UK, skills shortages, November 2026" },
  { text: "London Chamber of Commerce and Industry, YouGov survey, September 2026" },
  { text: "Bank of England, Monetary Policy Summary, December 2026" }
 ]
};

// The answers and figures behind the example Snapshot, as the form saves them.
const EXAMPLE_SNAPSHOT = {
 org: EXAMPLE_REPORT.company, sector: 'Manufacturing', turnover: '£50m to £100m', size: '251 to 1,000', ownership: 'Listed company', goal: 'growth', at: '2026-12-27',
 s1: '84.3m', p1: '4.6m', s0: '82.1m', p0: '6.2m', top: '10', staff: '412', wages: '15.2m', left: '74',
 ans: { commercial0: 3, commercial1: 3, operational0: 2, operational1: 3, financial0: 4, financial1: 2, people0: 3, people1: 3, innovation0: 2, innovation1: 3, market0: 4, market1: 4, strategy0: 3, governance0: 4, culture0: 2 },
 card: {
  today: 5.864, could: 8, groups: [
   { name: 'Operating model', today: 5.727, could: 8, items: [
    { name: 'Strategy and direction', today: 6, could: 8 },
    { name: 'Operating model and structure', today: 6, could: 8 },
    { name: 'Processes and capabilities', today: 4, could: 8 },
    { name: 'People and organisation', today: 6, could: 8 },
    { name: 'Technology and data', today: 6, could: 8 },
    { name: 'Governance and controls', today: 8, could: 8 },
    { name: 'Culture and behaviours', today: 4, could: 8 },
    { name: 'Customer experience', today: 6, could: 8 },
    { name: 'Commercial performance', today: 5, could: 8 },
    { name: 'Financial sustainability', today: 8, could: 8 },
    { name: 'Innovation and future readiness', today: 4, could: 8 } ] },
   { name: 'Six views of the business', today: 6, could: 8, items: [
    { name: 'Commercial health', today: 6, could: 8 },
    { name: 'Operational capability', today: 5, could: 8 },
    { name: 'Financial management', today: 6, could: 8 },
    { name: 'People and organisation', today: 6, could: 8 },
    { name: 'Innovation and future-readiness', today: 5, could: 8 },
    { name: 'Market position', today: 8, could: 8 } ] } ] }
};

if (typeof module === 'object') module.exports = EXAMPLE_REPORT;
