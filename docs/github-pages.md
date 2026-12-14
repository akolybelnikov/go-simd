# GitHub Pages UI

The public UI lives at <https://akolybelnikov.github.io/go-simd/> and is built
from this repository. It shares the embedded HTML, JavaScript and CSS with
`simdlab ui`. Browse all 23 operations and 58 methods, inspect the bundled sum
capture, view individual repeats, and download the rendered Markdown report.

The public catalog describes the implemented operations. It does not detect
the visitor's CPU or report the build runner as the visitor's host. The sample
shows its recorded measuring host. Full-catalog native benchmarks, other native
saved captures and agent chat require the local Go app. The separate [experimental addition runner](https://akolybelnikov.github.io/go-simd/browser/)
downloads Go WebAssembly and measures in a local browser worker. It supports
all 23 operations, selectable methods, 1–50 repeats, seven small-to-large sizes,
copy/AI handoff and Markdown/JSON downloads. Its v3 exports remain separate from
native captures, and browser goroutines do not establish native multicore scaling.
See [execution, sizes and limits](../examples/browserwasm/README.md).
The static website does not connect
to a loopback companion or request provider credentials.

The public interface links both execution paths prominently: an installation-free
WebAssembly demo and native installation on a local computer or cloud VM.
See [where to run](where-to-run.md) for executable examples, cloud report
retrieval and an optional SSH tunnel for the VM's native browser panel.

## Deploy from the repository

The [Pages workflow](../.github/workflows/pages.yml) builds and checks the public
export on relevant pull requests and pushes. Pushes to `main` deploy it through
the `github-pages` environment. **Run workflow** can deploy `main` manually.
Pull requests build an artifact without deploying it.

Enable **Settings → Pages → Build and deployment → Source → GitHub Actions**
once for this repository. The deploy job requires `pages: write` and
`id-token: write`; the build job only reads repository contents.
[GitHub Pages custom workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

## Analytics, link previews, and indexing

The export can include optional Google Analytics 4 page-view tracking. To enable
it, create a repository Actions variable named `GA_MEASUREMENT_ID` containing
the public `G-...` measurement ID. Do not put an API secret in the repository
or browser code. If the variable is unset, no Analytics code is included.
Hosted pages ask visitors to opt in before loading Google's tag; visitors can
decline or change their choice from **Privacy settings** in the footer.

Analytics records page views only. It does not send generated arrays, benchmark
outputs, or timings. The browser runner continues to keep measurements on the
visitor's device, and the locally installed native UI does not load website
analytics. Enabling Google Analytics makes an external Google request after
consent. The generated `privacy.html` explains the site's handling.

The Pages build generates the SIMD Lab favicon/app icons and a 1200 x 630 PNG
social card, then adds canonical URLs, Open Graph/Twitter preview metadata,
`robots.txt`, and `sitemap.xml` to the homepage, download page, and browser
runner. These files are static so social preview crawlers can read them without
running JavaScript or WebAssembly. The public homepage is exported from the
embedded UI; `site/index.html` becomes `download.html`, so the finalization
step applies metadata to the generated pages rather than relying on one source
HTML file.

The build launches a temporary native app, exports its catalog, and passes the
committed sample through the existing capture reader, analysis, and report
renderer. It never calls the benchmark run endpoint or a model. The browser
runner's assets are built alongside it; visitor measurements begin only after
the visitor chooses Run, and no results are uploaded. Only the generated
`dist/site` directory is uploaded. Local planning files and provider
configuration are excluded. Relative asset paths support the `/go-simd/` base.

## Preview locally

Use the Go version in `go.mod` and the SIMD setup from the
[installation guide](cli.md#install-the-cli-from-source).

Windows PowerShell:

```powershell
$env:GOEXPERIMENT = 'simd'
go build -trimpath -o bin/simdlab.exe ./cmd/simdlab
python scripts/build-site.py --binary bin/simdlab.exe --output dist/site
python scripts/build-browser-wasm.py --output dist/site/browser
python scripts/test-browser-wasm.py --output dist/site/browser
node --test examples/browserwasm/report.test.mjs
python scripts/finalize-site.py --output dist/site
node scripts/check-site.mjs dist/site
python -m http.server 8080 --directory dist
```

Open <http://localhost:8080/site/>. Serving under `/site/` also checks that
assets work under a project subpath. On Linux, build `bin/simdlab` with
`GOEXPERIMENT=simd` and use that path with `--binary`.

The download/setup page links to the verified `v0.1.0` Windows/Linux archives
and their SHA-256 files, with source installation still available. See the
[release guide](releases.md). Release packaging and publishing are separate
from Pages deployment; update pinned links when a new release is verified.
