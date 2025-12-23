/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
            10: "#F2F7FC",
            20: "#DCEAFC",
            30: "#C6DEFD",
            40: "#AFD1FD",
            50: "#99C4FD",
            60: "#83B8FE",
            70: "#6DABFE",
            80: "#569EFE",
            90: "#4092FF",
            100: "#2A85FF",
        },
        secondary:{
            100: "#0AB451",
        },
        extraPrimary: {
            10: "#A5D1F0",
            100: "#005DA5",
        },
        base: {
            10: "#F9F9FB",
            20: "#EFF1F5",
            30: "#DCDFEA",
            40: "#B9C0D4",
            50: "#7D89AF",
            60: "#5D6B98",
            70: "#4A5578",
            80: "#404869",
            90: "#30374F",
            100: "#111322",

        },

        "light-grey": "#F2F4F7",
        "dark": "#D0D5DD",
        "alert-green": "#12B76A",
        "alert-red": "#E93D3D",
        "alert-yellow" : "#F79009",
        "alert-error": "#F04438",
        "white": "#ffff",
    },
    },
  },
  plugins: [],
}

