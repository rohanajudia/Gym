# The muscle figure

These scripts turn the anatomy meshes of [BodyParts3D](https://github.com/Kevin-Mattheus-Moerman/BodyParts3D) into the files in `src/body` and one picture for the landing page:

- `muscles.glb`: the right half of the body in 26 named meshes, one per muscle group plus the neck and the plain body. The app mirrors it. Any glTF 2.0 viewer that knows `KHR_meshopt_compression` can open it.
- `outlines.json`: the outline of every muscle group from the front and the back, in a 400 × 1000 box.
- `plain.webp` and `lit.webp`: the same two views as pictures, neutral and with every muscle lit.
- `aside.webp`: the body turned by 43 degrees with the serratus lit, which the arms cover from the front.
- `thumb.webp`: the card on the Today screen. `public/about/img/body.webp`: the landing page.

You only need this to change the figure itself. The app builds without it.

```
git clone --depth 1 https://github.com/Kevin-Mattheus-Moerman/BodyParts3D
python3 -m venv env && env/bin/pip install numpy scipy scikit-image trimesh embreex fast-simplification pillow networkx
PYTHON=env/bin/python tools/body/build.sh BodyParts3D/assets/BodyParts3D_data work
```

It takes a few minutes and about 2 GB of disk space for the source meshes. The pictures need Playwright with its Chromium.

- Which muscle belongs to which group: `parts.py`. The names shown in the app are in `src/data/regions.ts`.
- Where tendon shows, the knee, and the trained build: `shape.py`.
- What the pictures show and from which angle: the list in `pictures.mjs`.
- How detailed the model is: the numbers after `simplify.mjs` in `build.sh`, as the largest error in millimetres for the muscles and for the plain body.

The figure is adapted from BodyParts3D and has its own licence. Keep `public/licenses/muscle-figure.txt` with it.
