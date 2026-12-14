/** Architecture contracts generated from the approved Application Design. */
module.exports = {
  forbidden: [
    { name: 'domain-is-pure', severity: 'error',
      comment: 'Domain must not import application or infrastructure. Define a port in application/ and implement it in infrastructure/.',
      from: { path: '^src/domain' }, to: { path: '^src/(application|infrastructure)' } },
    { name: 'application-not-infrastructure', severity: 'error',
      comment: 'Application depends on ports only. Wire adapters in src/main.ts.',
      from: { path: '^src/application' }, to: { path: '^src/infrastructure' } },
    { name: 'feature-public-api-only', severity: 'error',
      comment: 'Use another feature only through its public interface (src/features/<name>/api.ts), never its internals.',
      from: { path: '^src/features/([^/]+)/' },
      to: { path: '^src/features/([^/]+)/', pathNot: ['^src/features/$1/', '^src/features/[^/]+/api\\.ts$'] } },
    { name: 'no-circular', severity: 'error', comment: 'Break the cycle by moving the shared type inward.',
      from: {}, to: { circular: true } },
    { name: 'no-orphans', severity: 'warn', from: { orphan: true, pathNot: '\\.d\\.ts$' }, to: {} },
  ],
  options: { doNotFollow: { path: 'node_modules' }, tsPreCompilationDeps: true,
             tsConfig: { fileName: 'tsconfig.json' } },
};
