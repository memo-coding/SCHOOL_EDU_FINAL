const config = {
  plugins: [
    "@tailwindcss/postcss",
    {
      postcssPlugin: "fix-modern-colors-for-turbopack",
      Once(root) {
        root.walkDecls((decl) => {
          // Replace 'in oklab' and 'in oklch' with 'in srgb'
          if (decl.value.includes("in oklab")) {
            decl.value = decl.value.replace(/in oklab/g, "in srgb");
          }
          if (decl.value.includes("in oklch")) {
            decl.value = decl.value.replace(/in oklch/g, "in srgb");
          }

          // Replace color(display-p3 ...) with a transparent fallback
          // Turbopack's CSS parser does not support the color() function
          if (decl.value.includes("color(")) {
            decl.value = decl.value.replace(
              /color\(display-p3\s+[^)]*\)/g,
              "transparent"
            );
            // Catch any remaining color() usages
            decl.value = decl.value.replace(
              /color\([^)]*\)/g,
              "transparent"
            );
          }

          // Replace oklab(...) and oklch(...) function calls with transparent fallback
          if (decl.value.includes("oklab(")) {
            decl.value = decl.value.replace(/oklab\([^)]*\)/g, "transparent");
          }
          if (decl.value.includes("oklch(")) {
            decl.value = decl.value.replace(/oklch\([^)]*\)/g, "transparent");
          }
          if (decl.value.includes("lab(")) {
            decl.value = decl.value.replace(/lab\([^)]*\)/g, "transparent");
          }
          if (decl.value.includes("lch(")) {
            decl.value = decl.value.replace(/lch\([^)]*\)/g, "transparent");
          }
        });
      },
    },
  ],
};

export default config;

