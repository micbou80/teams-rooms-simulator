# Teams Rooms Simulator

[Open the simulator](https://micbou80.github.io/teams-rooms-simulator/) · [Download the standalone HTML](https://github.com/micbou80/teams-rooms-simulator/raw/refs/heads/gh-pages/index.html)

Practice running a hybrid meeting in a seven-seat, Blender-rendered meeting room. This independent training app simulates Microsoft Teams Rooms on Windows with one wall display and a tabletop controller.

![The meeting room and scenario whiteboard](guide/room.jpg)

## Start practicing

Select **Walk to whiteboard** and tap **Join a scheduled meeting** on the handwritten list. The room turns toward the table and takes you straight to the controller. Tap **Join** beside Weekly Sync. Follow the step beside the controller. A yellow arrow points to the next control as you work through menus and forms. The wall display updates as you use the controller. An underline marks the task in progress and a check mark shows each task you finish.

All **16 exercises** fit on one whiteboard, including wireless sharing from a laptop or phone, QR join, Direct Guest Join, room cabling and gallery controls. Search highlights matches in place. Progress stays in this browser.

Choose **Join a Zoom guest meeting** to practice Direct Guest Join. The Zoom logo appears on the Partner review invite on both screens. **Join with a meeting ID** also lets you switch from Teams to Zoom. Use the sample meeting ID `123 456 7890` and passcode `Room07`.

Use the information button beside any scenario and expand **Microsoft screenshots and guidance** to check the relevant examples. The **Quick guide** contains all 32 Microsoft screenshots. [The scenario review](guide/reference-check.txt) identifies reconstructed steps, including the Zoom provider UI and the in-person notes prompts.

In **Use Facilitator**, review the organizer’s agenda on a simulated phone, join from the console, check Notes and Chat, then open the recap on the phone. **Try voice and face recognition** lets you change example profiles and room settings to compare speaker attribution with video labels.

## Demonstrate a room to a customer

Open **Room planner** at the entrance or in **Training tools**. Compare four, seven or ten seats in the same Blender room. Switch between one and two displays, try the presentation preview, and compare a marker board with a content camera or a digital board. **Features & requirements** describes each scenario’s benefit and setup. The information button beside a lesson opens its entry.

- **Save room PNG** captures the selected design. Choose **Current room** to include the active meeting.
- **Save display PNG** in Training tools captures the wall screen at 1920 × 1080. The camera button in Remote view exports the room video with the selected framing and labels.
- **Choose logo** adds a local image to the home backgrounds for this session. Removing it or reloading restores the original. Check exports for customer branding before sharing.

Configuration previews leave the walkable seven-seat room unchanged. No content is sent to a real meeting or physical device.

## See the room remotely

Choose **Try People Labels remotely** on the whiteboard. Join Weekly Sync at the console, then select **Remote view**. In free practice, choose **Training tools → Remote view** during a meeting.

Compare the name of an enrolled participant with an anonymous participant number. The **People Labels** switch is a training aid. In Teams, names depend on recognition settings, profiles and the invitation. Right-click the video or select **…** to hide the panorama or turn off IntelliFrame for your own view. **Back to console** returns you to the same meeting.

## Navigation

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

The build bundles the room, interface, fonts, and speech clips into `docs/index.html`. The app needs no backend. Open the file locally or use any static server.

For the browser regression test, make Playwright and its Chromium browser available, then run `node test/meeting.cjs`. Set `CHROMIUM` to an existing Chromium executable or `PHOTO=1` to run with the photo fallback.

Every push to `main`, including a merged pull request, runs [Publish simulator](https://github.com/micbou80/teams-rooms-simulator/actions/workflows/publish.yml). The workflow installs locked dependencies, builds the simulator from source, publishes the standalone HTML to the root of `gh-pages` and requests a Pages build if GitHub hasn’t started one. The workflow checks that the live HTML matches the new build byte for byte. The download above uses the same published file.

To update the site, push your source changes to `main`. Leave Pages configured to deploy from the root of `gh-pages`. To retry a deployment, open **Actions → Publish simulator → Run workflow** and select `main`.

## Scope and privacy

No Microsoft account is required. The trainer uses fictional meetings, scripted audio, sample notes, and still participant images. It does not activate your microphone or camera, place calls, perform biometric recognition, or connect to live meetings. Browser storage retains completed scenarios where permitted.

The controller is an interactive reconstruction. Features and screen layouts vary by device, release and organization. The whiteboard is a training aid. See [reference notes and credits](guide/reference-check.txt) for the Microsoft documentation and known differences. Microsoft Teams and Microsoft product imagery belong to Microsoft. The Zoom wordmark belongs to Zoom Communications. This project is independent and has no vendor endorsement.

Room materials and lighting include CC0 assets from Poly Haven. Sample voices were synthesized using Kokoro-82M. Third-party font and software license notices are included in the HTML.
