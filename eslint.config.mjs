import next from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";

const config = [...next, ...typescript, { ignores: [".next/", "public/", "next-env.d.ts", "art/", "lineup/.cache/"] }];

export default config;
