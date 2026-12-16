# Air Canvas web dependencies

The original Aurora Air Canvas application by shard-c6 is distributed under the [MIT License](LICENSE). The bundled web dependencies retain the licenses below. Sizes and SHA-256 values for each bundled third-party file are in [THIRD_PARTY_MANIFEST.json](THIRD_PARTY_MANIFEST.json).

| Dependency | Pinned version and source | Purpose and files | License |
| --- | --- | --- | --- |
| MediaPipe Hands Legacy | [@mediapipe/hands 0.4.1675469240 npm archive](https://registry.npmjs.org/@mediapipe/hands/-/hands-0.4.1675469240.tgz) | `hands.js`, `hands.binarypb`, the packed assets loader and data (including the two palm detector models), the SIMD and baseline WebAssembly builds and their JS loaders, and the full and lite landmark models | [Apache-2.0](web/vendor/mediapipe/LICENSE) |
| Lucide | [lucide 1.93.0 npm archive](https://registry.npmjs.org/lucide/-/lucide-1.93.0.tgz) | The minified browser bundle that renders toolbar, status and notification icons | [ISC and MIT for the Feather-derived icons identified by the package](web/vendor/lucide/LICENSE) |
| Cairo | [Cairo 3.130 in Google Fonts](https://github.com/google/fonts/tree/d2528f6d1f43e7d9d0d2e1794afe2ad6fd7d56ba/ofl/cairo) | Local variable TTF with weights 200–1000 and a slant axis. The English interface uses system fonts. | [SIL Open Font License 1.1](web/assets/cairo-OFL.txt) |

## Provenance and maintenance

- The npm manifests declare no additional runtime npm packages. MediaPipe includes compiled runtime components and model files in the archive itself. The distribution does not enumerate every compiled component's version.
- MediaPipe tries the SIMD build first and provides a separate binary and loader for browsers without SIMD. The fast profile requests the lite landmark model. The balanced and high profiles request the full landmark model. All three use the same graph and bundled palm detector data. The version and package bytes match the version previously delivered by jsDelivr.
- Google's support for MediaPipe Legacy Solutions ended on March 1, 2023. The supported successor is MediaPipe Tasks Vision Hand Landmarker, which uses a different API and model bundle. Replacing the legacy pipeline would require testing gesture accuracy, input mapping, timing and browser performance again. The current engine stays on the version approved for the exhibition. [Legacy support notice](https://github.com/google-ai-edge/mediapipe/blob/master/docs/solutions/solutions.md) · [Hand Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker?tab=Web)
- Lucide remains actively maintained. Version 1.93.0 is the version returned by the previous unpkg URL on the review date. The bundled file is unchanged from the npm browser build. The former floating URL is replaced with a local file. Cairo retains the version already included in `v0.3.0`. [Lucide releases](https://github.com/lucide-icons/lucide/releases) · [Cairo project](https://github.com/Gue3bara/Cairo)

## Integrity and security review

The npm archive hashes were compared with the SHA-512 integrity fields from the public registry before the runtime files were extracted. The Cairo TTF matched the official file byte-for-byte. The web application serves runtime files from its own origin. The two GitHub repository links and the online license link in the About panel are optional destinations opened explicitly.

On 2026-12-17, exact npm package and version lookups in the [OSV API](https://google.github.io/osv.dev/api/) returned no advisories for MediaPipe Hands 0.4.1675469240 or Lucide 1.93.0. Package-name lookups in the [GitHub Advisory Database API](https://docs.github.com/en/rest/security-advisories/global-advisories) also returned no records. Keyword lookups for MediaPipe and Cairo font in the [NVD](https://nvd.nist.gov/developers/vulnerabilities) returned no matches. This checks known advisories at the package level. It does not individually identify all code compiled into the WASM binaries, cover undisclosed flaws, or assess the original Python application or the browser itself.

- Interface text, including notifications, is inserted as text. The stored language is mapped to one of two supported values. About links have fixed destinations and use `noopener noreferrer`.
- Camera acquisition requests video only after a user action. App code stops tracks and releases the detector on stop or page exit. It processes video in memory and exports the drawing layer to PNG. The web application has no tracking, analytics or camera upload integration.
- [The response headers](web/_headers) restrict runtime resources to the same origin, permit WASM compilation without enabling JavaScript string evaluation, deny framing, and allow camera use for the application origin. The Windows launcher applies the same header file over loopback. Read about [custom response headers](https://docs.netlify.com/manage/routing/headers/) for future static hosting.
