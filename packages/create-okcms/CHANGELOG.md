# create-okcms

## 1.0.3

### Patch Changes

- Fix infinite recursion: wrapper now resolves @oktis-works/cms via
  import.meta.resolve instead of shell PATH lookup; create-okcms <project>
  delegates to init, okcms <cmd> passthroughs correctly.

## 1.0.2

### Patch Changes

- Publish the wrapper under the unscoped name `create-okcms` (never under
  `@oktis-works/`), rebuild `dist/` from source in CI before publish, add the
  package to the build order and fix `bin` paths (`./dist/index.js`).

## 1.0.1

### Patch Changes

- Initial release of okcms CLI wrapper package
