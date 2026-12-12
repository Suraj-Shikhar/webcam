# WebCam — use your phone as your computer's webcam

**Live:** [webcam-five-rust.vercel.app](https://webcam-five-rust.vercel.app) · ▶ [Watch the demo reel](https://www.instagram.com/reel/Dg2e_igS_UJ/)

Turn an old or spare phone (iPhone or Android) into a sharp webcam for Zoom, Google Meet, Microsoft Teams, Discord and anything else.

- **Free.** No watermark, no ads, no account, no app to install on the phone.
- **Private.** The video goes straight from your phone to your computer over your home Wi-Fi. It is never uploaded anywhere.
- **Set it up once, then forget it.** The phone and computer find each other on their own and remember each other.
- **The camera is off unless your computer is watching.**

👉 **Open the site: https://webcam-five-rust.vercel.app**
(Backup link, same thing: https://suraj-shikhar.github.io/webcam/)

---

## What you need

- A phone with a camera (iPhone with iOS 15 or newer, or any recent Android phone).
- A Windows or Mac computer.
- Both on the **same Wi-Fi**.
- A phone charger and something to hold the phone (a small tripod or phone stand).
- **OBS Studio**, a free program that turns the phone's video into a webcam your apps can see. We install it in step 3.

---

## Setup (about 10 minutes, only once)

### Step 1: Set up the phone

1. Connect the phone to your home Wi-Fi.
2. Open the site on the phone: **https://webcam-five-rust.vercel.app**
   (iPhone: use **Safari**. Android: use **Chrome**.)
3. Tap **"📱 This is the camera (phone)"**.
4. When it asks to use the camera, tap **Allow**.
5. Stop the phone from going to sleep:
   - **iPhone:** Settings → Display & Brightness → **Auto-Lock → Never**.
     Also: Settings → Safari → Camera → **Allow** (on iOS 18+: Settings → Apps → Safari), so it never asks again.
   - **Android:** Settings → Display → **Screen timeout** → the longest option.
     Also: Settings → Apps → Chrome → Battery → **Unrestricted**.
6. Plug the phone into the charger, put it on its stand pointing at you, and **leave this page open**.
   The screen stays very dim to save battery. That's normal.

### Step 2: Connect the computer

1. On the computer, open the same site in Chrome or Edge: **https://webcam-five-rust.vercel.app**
2. Click **"💻 This is the computer"**.
3. Wait a few seconds. You should see the phone's camera picture appear.
4. Below the picture there's a link and a **Copy link** button. Click **Copy link**. You'll paste it in the next step.

> Picture not showing up? See [If something doesn't work](#if-something-doesnt-work) below.

### Step 3: Install OBS and make it a webcam

1. Download **OBS Studio** from **https://obsproject.com** and install it (just click Next through the installer).
2. Open OBS. If it shows an "Auto-Configuration Wizard", you can click **Cancel**.
3. At the bottom, in the box called **Sources**, click the **+** button and choose **Browser**.
4. Name it `Phone camera` and click **OK**.
5. In the window that opens:
   - **URL:** paste the link you copied in step 2.
   - **Width:** `1920`  **Height:** `1080`
   - Click **OK**.
6. The phone's picture now appears in OBS. If it doesn't fill the screen, right-click it → **Transform → Fit to screen**.
7. On the right, click **Start Virtual Camera**.
8. You can now close the website tab on the computer. OBS has its own copy.

### Step 4: Use it in your meeting app

In Zoom, Meet, Teams, Discord etc., open the video settings and pick **"OBS Virtual Camera"** as your camera.

- **Zoom:** Settings → Video → Camera → OBS Virtual Camera
- **Google Meet:** ⋮ More options → Settings → Video → Camera → OBS Virtual Camera
- **Teams:** Settings → Devices → Camera → OBS Virtual Camera

Done! 🎉

---

## Every day after that

1. Make sure the phone is on its charger with the WebCam page open (just leave it like that).
2. On the computer, open OBS and click **Start Virtual Camera**.

That's it. The phone's camera switches on by itself when OBS is watching and off again when you close OBS.

**Optional, Windows: one-click start.** Right-click the desktop → New → Shortcut, and paste:

```
"C:\Program Files\obs-studio\bin\64bit\obs64.exe" --startvirtualcam --minimize-to-tray
```

Then right-click the new shortcut → Properties, and set **Start in** to `C:\Program Files\obs-studio\bin\64bit`. Double-clicking it now starts OBS with the webcam already on.

---

## If something doesn't work

| Problem | What to do |
|---|---|
| The computer says "Looking for the phone…" forever | Make sure **both are on the same Wi-Fi** and no VPN is on. Or: on the computer, click **"Phone not found automatically?"** and type the **phone code** shown on the phone's screen. |
| Phone says "Camera blocked" | iPhone: Settings → Safari → Camera → Allow (iOS 18+: Settings → Apps → Safari). Android: tap the lock icon next to the address → Permissions → Camera → Allow. Then reload the page. |
| Picture freezes or goes black | Check the phone: the page must still be open and the screen on. If the phone restarted or the page was closed, just open the site again. It remembers everything and reconnects by itself. |
| Works at home but not at the office / hotel | Some Wi-Fi networks (guest, office, hotel) block devices from talking to each other. Use a home network or your computer's mobile hotspot. |
| The camera is facing the wrong way | Tap **Flip camera** on the phone. |
| Want to connect the phone to a different computer | On the phone tap **Reset**, then do the setup again. The old computer loses access. |
| Picture is sideways | Lock the phone's screen rotation, or in OBS right-click the picture → Transform → Rotate. |

**Tip for important meetings:** open OBS and check the picture a minute before the meeting starts.

---

## Is it safe?

- **The video never leaves your home.** It goes directly from the phone to your computer over your Wi-Fi.
- To find each other, the phone and computer exchange a short, **encrypted** "hello" through several free public relay servers (the [Nostr](https://nostr.com) network). The relays only pass along this scrambled hello. They cannot see your video, and nobody can join without the phone's secret code.
- The phone only pairs with **the first computer** that connects. After that it stops being findable on the network, and the code disappears from its screen.
- Your public IP address is looked up (via [ipify](https://www.ipify.org), or [icanhazip](https://icanhazip.com) as backup) so the phone and computer can tell they're on the same Wi-Fi. It's scrambled (hashed) before use and never stored.
- No accounts, no tracking, no ads. All the code is right here in this repository.

---

## How it works (for the curious)

1. **Finding each other:** both devices look up the home's public IP address and turn it into a private "meeting room" name. Devices on the same Wi-Fi get the same room. The phone gives its secret code to the first computer that shows up there.
2. **The introduction:** using that secret code, both devices swap connection details (encrypted) through several public Nostr relays at once. If some relays are down, the others still work. This takes about two seconds.
3. **The video:** after that, the phone streams straight to the computer using WebRTC, the same technology video calls use. The relays are no longer involved.

---

## For developers

A static site with no build step: `index.html`, `app.js`, and `trystero.js` (a bundled copy of [Trystero](https://github.com/dmotz/trystero), so the site doesn't depend on a CDN). Host it anywhere that serves HTTPS, because browsers only allow the camera on secure pages.

```
npm install
npm test          # end-to-end test with a fake camera; needs Chrome and internet
npm run bundle    # rebuild trystero.js after updating the trystero package
```

## License

MIT © OriginRazor. Bundled third-party code is listed in [THIRD_PARTY_LICENSES.txt](THIRD_PARTY_LICENSES.txt).
