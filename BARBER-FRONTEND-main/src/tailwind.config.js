// tailwind.config.js
/** @type {import('tailwindcss').Config} */
export default {
  // CRITICAL: Ensure content path is correct
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {},
  },
  // We rely on the separate postcss.config.js file to handle the plugins.
  plugins: [], 
  
  // NOTE: The problematic 'postcss' block with 'require()' syntax is REMOVED
  // to avoid the 'require is not defined' error in the ES module context.
}