# Teams Rooms Simulator

[Open the simulator](https://micbou80.github.io/teams-rooms-simulator/) · [Download the standalone HTML](https://github.com/micbou80/teams-rooms-simulator/raw/refs/heads/main/docs/index.html)

Practice running a hybrid meeting in a seven-seat, Blender-rendered meeting room. This independent training app simulates Microsoft Teams Rooms on Windows with one wall display and a tabletop controller.

![The meeting room and scenario whiteboard](guide/room.jpg)

## Start practicing

Select **Walk to whiteboard** and choose a colored note. Start with **Your first meeting**. Turn toward the table and select **Walk to console**, then tap **Join** beside Weekly Sync. The wall display updates as you use the controller.

The nine exercises cover scheduled and instant meetings, joining by ID, microphone and camera controls, HDMI sharing, meeting layouts, Facilitator, recognition, and in-person notes. See the [practice guide](guide/start-here.txt) for sample details.

| Key | Action |
| --- | --- |
| 1 | Room view |
| 2 | Touch console |
| 3 | Wall display |
| 4 | Whiteboard |
| WASD or arrow keys | Walk |
| Escape | Close a panel or step away |

WebGL 2 enables free movement. A photographic mode keeps the exercises available in browsers without it. Save the standalone HTML file and open it in a current desktop browser for offline practice.

## Build and publish

Use Node.js 22 or later. Run these commands from the repository root.

```sh
npm ci
npm run build
```

The build bundles the room, interface, fonts, and speech clips into `docs/index.html`. The app needs no backend. Open the file locally or use any static server. GitHub Pages serves the root of the `gh-pages` branch. The branch contains the contents of `docs/` from `main`. To publish an update, rebuild and commit your changes on `main`, then run the following from the repository root with a clean working tree.

```sh
git push origin main
git fetch origin gh-pages
git worktree add --detach ../teams-rooms-site origin/gh-pages
cp docs/index.html docs/.nojekyll ../teams-rooms-site/
git -C ../teams-rooms-site add index.html .nojekyll
git -C ../teams-rooms-site commit -m "Update the simulator"
git -C ../teams-rooms-site push origin HEAD:gh-pages
git worktree remove ../teams-rooms-site
```

## Scope and privacy

No Microsoft account is required. The trainer uses fictional meetings, scripted audio, sample notes, and still participant images. It does not activate your microphone or camera, place calls, perform biometric recognition, or connect to live meetings. Browser storage retains completed scenarios where permitted.

The controller is an interactive reconstruction. Features and screen layouts vary by device, release and organization. The whiteboard is a training aid. See [reference notes and credits](guide/reference-check.txt) for the Microsoft documentation and known differences. Microsoft Teams and Microsoft product imagery belong to Microsoft. This project is independent and is not endorsed by Microsoft.

Room materials and lighting include CC0 assets from Poly Haven. Sample voices were synthesized using Kokoro-82M. Third-party font and software license notices are included in the HTML.
