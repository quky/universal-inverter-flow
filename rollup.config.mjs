import json from '@rollup/plugin-json';
import nodeResolve from '@rollup/plugin-node-resolve';
import terser from '@rollup/plugin-terser';
import typescript from '@rollup/plugin-typescript';

export default {
  input: 'src/index.ts',
  external: [],
  output: {
    file: 'dist/universal-inverter-flow.js',
    format: 'es',
    inlineDynamicImports: true,
    sourcemap: false,
  },
  plugins: [
    nodeResolve({
      browser: true,
    }),
    json(),
    typescript({
      tsconfig: './tsconfig.json',
      include: ['src/**/*.ts', 'src/**/*.json'],
      exclude: ['tests/**/*'],
      declaration: false,
    }),
    terser({
      format: {
        comments: false,
      },
    }),
  ],
};
