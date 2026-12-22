/* Page text. Generated data lives in locked.js. */

window.PUZZLE = {
  friend:  "Bhargav",
  partner: "Tejal",
  me:      "Me",            // TODO: your name, as he calls you
  date:    "24 January 2027", // TODO: the wedding date, written how you like

  intro: {
    kicker:  "A small wedding gift",
    title:   "For {friend} & {partner}",
    message: "I couldn't fit what I wanted to give you in a box, so I hid it behind a few puzzles instead. "
           + "Solve them all and it's yours.<br><br>No googling. Asking {partner} is allowed, sadly.",
    button:  "Let's begin"
  },

  levels: [
    {
      title:   "Now playing",
      prompt:  "Da... da-da da da daaa daaa.<br><br>"
             + "<span class='emoji'>7\uFE0F\u20E3 🌍 🪖</span><br><br>"
             + "You played it for me once, and now I can't get it out of my head.<br><br>"
             + "<b>Name the song.</b>",
      hint:    "Two people, one guitar riff, and every football stadium on earth chanting it.",
      success: "Correct. Thanks for ruining my brain with that riff, forever."
    },
    {
      title:   "Definitely not that",
      prompt:  "Let's settle this once and for all.<br><br>"
             + "<span class='letters'>L S D</span><br><br>"
             + "<b>What does it actually stand for?</b> (No, not that.)",
      hint:    "It's about sound. And it's fast. And it disambiguates.",
      success: "Exactly what I'd tell the police too."
    },
    {
      title:   "Over the board",
      prompt:  "29th March. Game 2. You had the white pieces.<br><br>"
             + "<b>What was your 22nd move?</b><br>"
             + "<span style='font-size:14px;color:var(--muted)'>(Algebraic notation, like Nf3)</span>",
      hint:    "A knight went somewhere it absolutely wasn't welcome.",
      success: "Still the move I think about when I play."
    }
  ],

  // Random replies to a wrong answer
  wrong: [
    "Nope. Try again.",
    "Not quite. Ask {partner}?",
    "Wrong, but confidently wrong. Respect.",
    "Close? Maybe. Correct? No.",
    "That's a no from me."
  ],

  finale: {
    kicker:  "You did it",
    title:   "Congratulations, {friend} & {partner}",
    message: "Every puzzle is solved, so here's the actual gift. Grab {partner}, find a quiet "
           + "minute, and press play.<br><br>With all my love,<br>{me}",
    button:  "Open your gift",
    qrNote:  "On another device? Scan this instead."
  }
};
