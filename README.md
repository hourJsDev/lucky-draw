# NLF CCV Lucky Draw

Open **Lucky Seat.html** to play offline, or open the hosted game address in a desktop or mobile browser. The control bar is below the game. On a computer, click inside the game to use the shortcuts with the physical **Ctrl** key, including on macOS.

## Run the draw

| Shortcut | Action |
| --- | --- |
| **Ctrl+1** | Draw from the left section |
| **Ctrl+2** | Draw from the center section |
| **Ctrl+3** | Draw from the right section |
| **Ctrl+4** | Draw from all sections |
| **Ctrl+5** | Return to the lobby after a winner is announced |
| **Ctrl+6** | Toggle game sound |
| **Ctrl+7** | Enter or exit fullscreen |
| **Ctrl+8** | Open winner history from the lobby, or close it |
| **Ctrl+9** | Ask to clear all winners |

Select a section in the control bar or use its shortcut to start a draw from the lobby and allow about 20 seconds for the winner announcement. Read the section, row, and seat shown on the winner screen. Left and right are from the stage looking toward the audience, and Row 1 is closest to the stage. Choose Continue or press Ctrl+5 once the celebration is finished. The camera pulls back to the lobby in the same page.

## Host from the stage in MC Mode

Click **MC MODE** below the game to step onto the stage. Use **WASD** to walk, or use **Up** and **Down** to move and **Left** and **Right** to turn. Drag the view to look up, down, or around. Press **Space** to jump. Walk through the aisles or use the steps to reach the stage.

Approach the stage console from the audience side and click **Left**, **Center**, **Right**, or **All seats**. You control the camera and can walk while the draw runs. Once the winner is announced, follow the spotlight to the winning seat. **Continue** clears the announcement so you can run another draw. MC Mode uses the regular winner history and requires WebGL 2.

On a phone, MC Mode keeps its touch controls inside the venue view with a 10% inset. Portrait play uses a square game view. Drag the joystick to walk, drag the scene to look around, and tap **Jump**. The draw console uses larger touch buttons when you approach it. Use **Exit MC** to return to the regular mobile layout. Phones start with lighter 3D models and a smaller drawing buffer. The game raises the resolution after steady frame times in the lobby and lowers it if rendering slows. Browsers without WebGL 2 can run the regular draw using Canvas 2D.

## Manage winner history

Choose History or press Ctrl+8 in the lobby. Use the arrow keys to scroll, and press Esc or Ctrl+8 to close. History is saved in the current browser, and seats drawn already are excluded from future draws.

For a fresh event, choose Reset or press Ctrl+9. Then choose Confirm reset or press Enter. Press Esc at the confirmation prompt to cancel. Clearing history makes all seats in the current layout eligible again.

## Change the seat layout

In the lobby, click **Seat layout** below the game. Set **Rows** and **Chairs per row** for the Left, Center, and Right sections. Adjust the individual **Row … chairs** fields for uneven rows. Each section supports 1–12 rows with 1–9 chairs per row. Click **Save layout** to apply the changes immediately. To return to the original 135-chair setup, choose **Restore photo layout**, then **Save layout**.

The layout is saved in the current browser profile for the address you opened. Use the same address on that device to load it again. Another device or browser can have its own layout. A paired phone uses the display’s active layout. Winner history is saved separately for each layout and returns when you restore that layout.

## Projector setup

Choose Fullscreen or press Ctrl+7. The game uses a 19:8 frame and fits it inside the available screen. Test the sound and keyboard before the event. If a shortcut changes browser tabs, return to the game and click in the page before trying again.

## Use a phone as the remote

1. On the display computer, run `npm install` once, then run `npm start` from this project folder. Keep Terminal open while you use the remote.
2. Open the display address printed in Terminal. The default is `http://127.0.0.1:4173/`. Use this address for phone control instead of opening the HTML file directly.
3. Connect the phone and display computer to the same Wi-Fi. On the display, click **Phone remote** and scan its QR code with the phone’s camera. Close the QR dialog after pairing. The phone stays connected.
4. Tap a draw, sound, history, reset, or continue button on the phone. Use **Disconnect phones** in the display’s QR dialog when the event ends.

Phone control runs on the local network and needs no internet after installation. Keep the QR code private while pairing. If the phone cannot reach the display, try a network that lets devices reach each other. If the display has multiple network adapters, start the server with `LUCKY_LAN_IP=192.168.1.25 npm start`, replacing the example address with the display computer’s Wi-Fi address.

The phone’s **Fullscreen** button highlights the display’s Fullscreen control. Chrome requires a local click or Ctrl+7 to enter fullscreen. After setup, the local buttons and shortcuts work alongside the paired phone.

## Host the game and phone remote online

The online remote needs a running Node.js web service. The repository includes a [Render Blueprint](render.yaml) for this option. Your existing static Vercel build can still serve the game by itself.

1. [Deploy the relay on Render](https://render.com/deploy?repo=https%3A%2F%2Fgithub.com%2FhourJsDev%2Flucky-draw) or create a Blueprint from the GitHub repository in the Render dashboard. The Blueprint builds the game, starts the relay, and generates `LUCKY_HOST_PASSWORD`. Use one service instance so the phone and display share the same relay.
2. Open the service’s HTTPS address on the display computer. Sign in with username **host** and the generated password shown under the service’s Environment settings.
3. Click **Phone remote**, scan the QR code, and close the pairing dialog on the display. The phone can use mobile data or a different Wi-Fi network. Keep the QR link private while a session is active.
4. Click **Disconnect phones** when the event ends. Restarting the relay also ends active pairings. Winner history stays in the display browser.

The service uses Render’s `PORT` and `RENDER_EXTERNAL_URL`. On another Node.js host, use `npm ci --include=dev && npm run build`, followed by `npm start`. Set `LUCKY_PUBLIC_ORIGIN` to the public HTTPS origin and set `LUCKY_HOST_PASSWORD` to a randomly generated secret of at least 24 characters. Terminate HTTPS at the hosting provider or reverse proxy. Keep that password out of GitHub and share only the QR code with the person operating the phone.

The static game’s Phone remote dialog links to the [Lucky Draw relay](https://nlf-ccv-lucky-draw-remote.onrender.com/). For a different relay deployment, set the static build’s `LUCKY_REMOTE_DISPLAY_URL` to that service’s HTTPS origin and redeploy. The QR code is generated on that display, using the relay.
