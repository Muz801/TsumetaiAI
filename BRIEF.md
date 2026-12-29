# Brief

What I want from this page, gathered from the decisions I made while directing the design. `design/DESIGN.md` explains how each part looks. This file explains what matters. Where `design/MOTION.md` asks for something else, it wins: I wrote this before trying the finished page.

## Goal

A landing page for a made-up Japanese soda, good enough to be taken for a real brand, built by a small team of agents under my direction.

## Who it is for

People who build software and want to see what a small, well directed team of agents can do. They will look at the page first and at how it was made right after.

## What I want people to feel

They arrived somewhere at night. It has to feel like a website with life in it, never like slides passing by.

## What I love and nobody may weaken

- The first screen, and the flight into the moon that becomes the light of the machine.
- The can that really leaves the window and falls into the tray.
- One large can in each scene of the brand.
- The ingredients, the cat drinking, the three cans, the cat on the crate.

## What I already rejected

- Boxes, cards or bars behind the text. Text goes straight on the drawing, clean.
- Anything that sends the visitor away from the machine to read about a can.
- A story told in steps. The drawings carry the brand instead.
- The temperature going above 3 °C.
- The cat on the crate blinking.
- A giant brand name in the footer.

## Done means yes to all of these

1. Every drawing appears in the order of the design, with the approved texts word for word.
2. Scrolling from the first screen goes into the moon and comes out at the machine.
3. Pressing any can, in the window or on the buttons, takes it out of the window, drops it in the tray and shows its name, what it is for, its mix and its three meters, without scrolling.
4. Choosing another can puts the previous one back.
5. No text sits on a box, and nothing covers a text at any scroll position, even if the visitor stops halfway.
6. The temperature starts at 3 and only goes down.
7. In the sip, drawing, name and text fit in one screen.
8. The three flavors can be compared in Flavors with mouse, touch and keyboard.
9. The eyes of the cat on the crate stay lit and still.
10. "See how it was made" is the last thing before the footer.
11. There is no sideways scrolling from 320 to 1920 px.
12. With animations turned off, everything can still be read and used.
13. `node checks/check.mjs` says PASS.

## If something has to give

Effects give first. Reading the texts and using the machine never do.
