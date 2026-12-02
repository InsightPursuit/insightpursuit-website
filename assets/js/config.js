/* Public site configuration. Everything here ships to the browser, so never put
   secrets, database URLs or private API keys in this file. */
window.IP_CONFIG = {
  // Shows the "Preview" banner. Set to false for the public launch.
  preview: false,

  // Where the early-access form posts. "netlify" uses Netlify Forms (approved by matt,
  // 12 Nov 2026). Leave empty to disable. While empty, the form validates but tells the visitor plainly
  // that nothing was sent. See website/README.md, "Connecting the form".
  formEndpoint: "netlify",

  // Saved example shown in the walkthrough. Files live in data/examples/.
  // "draft" examples render only while preview is true, with a "Draft" label.
  // "approved" examples render on the public site. See data/example.schema.md.
  demoExample: "data/examples/gta6-release-timing.json",

  // Creator Radar checkout (Stripe Payment Links, card required, 7-day trial).
  // Paste the two https://buy.stripe.com/... links here once matt's Stripe account is open.
  // While a link is empty the button explains checkout opens soon and nothing is charged.
  // Set foundingOpen to false once the 20 founding spots are gone; the page then shows $19.
  radarCheckout: {
    founding: "https://buy.stripe.com/aFabJ366H4WKefw3cgaZi00",
    standard: "https://buy.stripe.com/28E00l3YzfBo6N4aEIaZi01",
    foundingOpen: true,
    manage: "https://billing.stripe.com/p/login/aFabJ366H4WKefw3cgaZi00"   // Stripe customer portal login link, for "Manage or cancel"
  }
};
