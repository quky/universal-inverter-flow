# Third-Party Licenses

`dist/universal-inverter-flow.js` is distributed as a self-contained minified ES module bundle built with Rollup and Terser (`format.comments: false`). Because minification strips inline license comments, this file preserves the copyright and license notices required for bundled runtime dependencies.

## Bundled Runtime Dependencies

The compiled bundle includes code from the following open-source packages:

| Package | Version | License | Copyright Holder |
|---|---|---|---|
| `lit` | `3.3.3` | `BSD-3-Clause` | Copyright (c) 2017 Google LLC |
| `lit-html` | `3.3.3` | `BSD-3-Clause` | Copyright (c) 2017 Google LLC |
| `lit-element` | `4.2.2` | `BSD-3-Clause` | Copyright (c) 2017 Google LLC |
| `@lit/reactive-element` | `2.1.2` | `BSD-3-Clause` | Copyright (c) 2017 Google LLC |

### BSD 3-Clause License (Lit Project)

```text
BSD 3-Clause License

Copyright (c) 2017 Google LLC. All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this
   list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the documentation
   and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its
   contributors may be used to endorse or promote products derived from
   this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

## Build & Test Tooling (`devDependencies`)

Development and browser verification dependencies (`typescript`, `rollup`, `@rollup/plugin-*`, `vitest`, `happy-dom`, `playwright-core`, and `tslib@2.9.1` under `0BSD`) are used strictly at build and test time and are not shipped as external runtime dependencies.
