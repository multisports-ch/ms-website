import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
    ...nextVitals,
    ...nextTs,
    {
        rules: {
            // Apostrophes are everywhere in French UI text and render fine in JSX
            "react/no-unescaped-entities": "off",
            // Admin pages load data in useEffect; tracked in CLAUDE.md backlog, warn until refactored
            "react-hooks/set-state-in-effect": "warn"
        }
    },
    // Override default ignores of eslint-config-next.
    globalIgnores([
        // Default ignores of eslint-config-next:
        ".next/**",
        "out/**",
        "build/**",
        "next-env.d.ts"
    ])
]);

export default eslintConfig;
