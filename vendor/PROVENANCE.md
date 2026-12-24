# Vendored files

Nothing here is fetched at build or run time. Every file is copied byte for byte from a commit, with `git show <commit>:<path>`, and pinned by its SHA-256. `.gitattributes` marks `vendor/**` as binary, so git never rewrites line endings in them.

Do not edit these files. A change means a new copy from a new commit, a new digest here, and a change to the specification that names the commit.

## BIBSS v1.7

From `Skreen5hot/BIBS` at commit `1e5bdc6` (BIBSS v1.7, `BIBSS-V1.7-SPEC.md`). Each file keeps its path from the repository root under `vendor/bibss/`. `vendor/bibss/vendor/PROVENANCE.md` is BIBS's own record for Papa Parse 5.4.1 (MIT). BIBS is MIT-licensed (`vendor/bibss/LICENSE`).

| File | SHA-256 |
| --- | --- |
| `vendor/bibss/LICENSE` | `2154e0221f7e5119b2d45842fcd4be421c11c5d64a459601f2c35f53710c487a` |
| `vendor/bibss/src/adapter-cism-raw.mjs` | `35344432c8f6b47438fb598a9b83ca7fa15d338cbef720a40e87f131f780f5b4` |
| `vendor/bibss/src/adapter-jsonschema.mjs` | `4768d01c7da0aff6d1adbd9a81ef0b35996e9a731b71149087541a3dd0726d48` |
| `vendor/bibss/src/adapter-registry.mjs` | `3c2a10d65f54cd6fe54c6fa1306251e280a333bec887e66f6a80db888f030243` |
| `vendor/bibss/src/array-infer.mjs` | `e26b9048f41dc23a2ba41a13f12f9698354c723748de22ae4175c6e11aab5701` |
| `vendor/bibss/src/bibss.mjs` | `a52b1f302f3438588e248e5ce59ddffab1f506b08549d723822134beff32ca3a` |
| `vendor/bibss/src/cross-kind-union.mjs` | `1dba90d5a75877aa1b006d7e0927d5c57fe4700a1653cd1f22bcbd8218932b4b` |
| `vendor/bibss/src/csv-narrow.mjs` | `274a26f1a606a29f39402d2079e0318fccdfc4fc1523723e10dab66b4d94448a` |
| `vendor/bibss/src/csv-normalize.mjs` | `91bd5797328dfb558d19831a258d38a6941da8a65564e40297b05ebdc1429ab8` |
| `vendor/bibss/src/ids.mjs` | `17bf6fa5f93b51ae26d45fb314e7540010711c28f4eeb809f46f5a7613fe32e7` |
| `vendor/bibss/src/inference-engine.mjs` | `d2bd03a2d69bff893f88beb2be087a00d7c4e911ad7aac70fd4730d78e943d67` |
| `vendor/bibss/src/json-normalize.mjs` | `df4bcba60fc1a534bb9a0f3f90837f371f75ce49dd0530b8085bc34d55a4675f` |
| `vendor/bibss/src/primitive-resolve.mjs` | `1be197b8b5ab8a9529d25f134b40628e51e30a7db64129bd2adbb1ddd0e42e4b` |
| `vendor/bibss/src/property-merge.mjs` | `9d9ff2b408508d0f87758d2ace24b7555aa9c1cf60e96c95de40867b47058756` |
| `vendor/bibss/src/sampling.mjs` | `4b38c1e7fe0758c18fc40cda525745428a350656d86ca752a78a6d2e4d508845` |
| `vendor/bibss/src/sha256.mjs` | `0164567a23b7235bd8aca33dca9681be4a4913345da9a2b103887b9be8b3d9d4` |
| `vendor/bibss/src/type-distribution.mjs` | `1469b2b2b30b3913033adda25e58339080f9d271eed2746b3b2ee7153effa0a3` |
| `vendor/bibss/src/types.mjs` | `6836388a1cc46668ab98f959a31792c6e3f3dd2b829645ed7d462396a89dd9b8` |
| `vendor/bibss/vendor/PROVENANCE.md` | `b57ffb7dae5300906290260fc9f55a1488296f492aeb87ad80a0bdd0d9181cd4` |
| `vendor/bibss/vendor/papaparse.mjs` | `eb321aae09b96a6e5c0797250145809ccdc46319fcc2b569d6af15d8106f4368` |

## NSC validator, NSC-VAL v0.4 (`nsc-validator/1.2.0`)

From `Skreen5hot/nsc` at commit `d1452d4` (tag `v1.2.0`), the build NSC released on 2026-12-24 with schema `1.0-draft.4` frozen (NSC-GEN v0.5, G15). It replaces the copy from commit `44494fb` (spec v0.3.2, `nsc-validator/1.0.0`), which NSC-GEN v0.4.1 at `effddf0` keeps. Each file keeps its path from the repository root under `vendor/nsc-validator/`. `vendor/nsc-validator/vendor/PROVENANCE.md` is the validator's own record for its generated schema module and its SHA-256 implementation. The validator is MIT-licensed (`vendor/nsc-validator/LICENSE`).

| File | SHA-256 |
| --- | --- |
| `vendor/nsc-validator/LICENSE` | `2154e0221f7e5119b2d45842fcd4be421c11c5d64a459601f2c35f53710c487a` |
| `vendor/nsc-validator/src/admission.mjs` | `3eded7c3403d0bf5234f2e3aa87f6795474fc87842fc4dae8c2247f14a2fc7cd` |
| `vendor/nsc-validator/src/contract-index.mjs` | `5cde8924f3d1875c86a462191ef3452502b11e027076dd75b4898361ff7a2b33` |
| `vendor/nsc-validator/src/jcs.mjs` | `6c49af25021e2002cc6c4ff4ac41ee7699dae4bc11368fdf09717cffbd6b6a7b` |
| `vendor/nsc-validator/src/locator-grammar.mjs` | `422f7b73c6420b85aff8d14aeabcb7d6036b4f0be40fb617ebe231fcb31912d8` |
| `vendor/nsc-validator/src/normalization.mjs` | `818c8119c7ecc7ca42ec91273e1cab792239b11b2ae961c12c6ef379cb853316` |
| `vendor/nsc-validator/src/nsc-validator.mjs` | `9a64cb9ece2dd073a9ab559d47f333cb009d40c28d4754af835bcb75029be288` |
| `vendor/nsc-validator/src/pointer.mjs` | `b9bee1b947ab87ff3eabdb0f9da5ec11e53eeae7795e5dce0db070749f226238` |
| `vendor/nsc-validator/src/report.mjs` | `c87e61d6f193c7bdd6987a85dc1a9a9dde595ceb51739b8937fe782cd5966912` |
| `vendor/nsc-validator/src/rules-provenance.mjs` | `8896940dd6d111ea6d3e138ad9bb4d6b9d21044dcb4801a9877dcd349357827c` |
| `vendor/nsc-validator/src/rules-reference.mjs` | `5e8406d79b5b6a23926f98491a18597750d6848f9b23f5fa82435f06920ceede` |
| `vendor/nsc-validator/src/rules-value.mjs` | `53ffb5335605538f0ecb7d94564eb4952343e65eee7586add168cbcd5680206f` |
| `vendor/nsc-validator/src/schema-check.mjs` | `65683cf0f33648ed2f2706b0b935045ff8d18d4c863af3ddeaf5b45c1b25d2d6` |
| `vendor/nsc-validator/src/strict-json.mjs` | `2fa149af5d79edd203046f6916564603eb8417191026caeac2830db2cbb2e997` |
| `vendor/nsc-validator/src/types.mjs` | `6ec6953d13a06683efdc98cea2b3f34b7915255d44191432ce0ca5f67b2e1cb8` |
| `vendor/nsc-validator/vendor/PROVENANCE.md` | `4b47ce978b7503ef12937117afdc2f56b6e74c16989feb8c8a54a3938ed4a9f8` |
| `vendor/nsc-validator/vendor/nsc-schema-validate.mjs` | `ddb9b90f02d45ebe9a503d1b87d88b1fd1c08944e27f43aaf691f34dfe477fbc` |
| `vendor/nsc-validator/vendor/sha256.mjs` | `0164567a23b7235bd8aca33dca9681be4a4913345da9a2b103887b9be8b3d9d4` |

## Test runner

`test/run.mjs` and `test/_assert.mjs` are copied unchanged from `Skreen5hot/nsc` at commit `44494fb`. They are part of the workspace, not the library.

| File | SHA-256 |
| --- | --- |
| `test/_assert.mjs` | `0051cbf7baeebb7484d2823ee3022f5865b857e92b2dc99ff8c3fdff2ea71e1c` |
| `test/run.mjs` | `5d23368d4caf24b824eaeaa3392736d4412c1931236e01f61c4d4bbc6b837b88` |
