# Third-party notices

The local copy of [okx/xlayer-sdk](https://github.com/okx/xlayer-sdk/tree/31161954c8c279276aecb7c260dc286ca70750cb/pqc/js) contains the unmodified `pqc/js/package.json` and `pqc/js/ml-dsa/index.js` at commit `31161954c8c279276aecb7c260dc286ca70750cb`. The SLH-DSA files and upstream test suite are omitted. OnRush uses only the ML-DSA entry point.

The upstream [package manifest](https://github.com/okx/xlayer-sdk/blob/31161954c8c279276aecb7c260dc286ca70750cb/pqc/js/package.json) declares `MIT OR Apache-2.0`. The included files are distributed under [Apache License 2.0](vendor/xlayer-pqc/LICENSE-APACHE).

Other runtime packages are fetched from npm during installation. See [package-lock.json](package-lock.json) for exact versions, integrity values and package license metadata. The OnRush source license does not grant rights to third-party trademarks or imply endorsement by OKX.
