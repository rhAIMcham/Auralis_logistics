window.InitUserScripts = function() {
  window.Script1 = function() {
    // ✏️ Saved answers. Replace the key names in quotes with your real localStorage keys.
    var q1  = localStorage.getItem("AISales_q1")  || "(no response saved)";
    var q2a = localStorage.getItem("AISales_q2") || "(no response saved)";
    var q2b = localStorage.getItem("AISales_q3") || "(no response saved)";
    var q2c = localStorage.getItem("AISales_q4") || "(no response saved)";
    var q3a = localStorage.getItem("AISales_q5") || "(no response saved)";
    var q3b = localStorage.getItem("AISales_q6") || "(no response saved)";
    var q3c = localStorage.getItem("AISales_q7") || "(no response saved)";
    var q4a = localStorage.getItem("AISales_q8") || "(no response saved)";
    var q4b = localStorage.getItem("AISales_q9") || "(no response saved)";
    var q4c = localStorage.getItem("AISales_q10") || "(no response saved)";
    var q5  = localStorage.getItem("AISales_q11")  || "(no response saved)";
    var q6  = localStorage.getItem("AISales_q12")  || "(no response saved)";
    var q7a = localStorage.getItem("AISales_q13") || "(no response saved)";
    var q7b = localStorage.getItem("AISales_q14") || "(no response saved)";
    var q7c = localStorage.getItem("AISales_q15") || "(no response saved)";

    function loadScript(src, onload) {
      var s = document.createElement("script");
      s.src = src;
      s.onload = onload;
      s.onerror = function() { console.error("Failed to load: " + src); };
      document.head.appendChild(s);
    }

    function buildAndDownload() {
      console.log("[LeaderPDF] buildAndDownload start");
      PDFLib.PDFDocument.create().then(function(pdfDoc) {
        console.log("[LeaderPDF] PDFDocument created");
        return Promise.all([
          pdfDoc.embedFont(PDFLib.StandardFonts.Helvetica),
          pdfDoc.embedFont(PDFLib.StandardFonts.HelveticaBold)
        ]).then(function(fonts) {
          console.log("[LeaderPDF] fonts embedded");
          var font     = fonts[0];
          var fontBold = fonts[1];
          var margin   = 50;
          var pageW    = 595;
          var pageH    = 842;
          var maxWidth = pageW - margin * 2;
          var lineH    = 17;
          var FOOTER_RESERVE = 70;

          // ✏️ Brand color, derived from 060732
          var NAVY       = PDFLib.rgb(6 / 255, 7 / 255, 50 / 255);
          var NAVY_TINT  = PDFLib.rgb(0.90, 0.90, 0.95);
          var WHITE      = PDFLib.rgb(1, 1, 1);
          var BODY_GRAY  = PDFLib.rgb(0.20, 0.20, 0.22);
          var MUTED_GRAY = PDFLib.rgb(0.45, 0.45, 0.48);

          // ── Form, for the fillable reflection fields ────────────────
          var form = pdfDoc.getForm();
          var fieldCounter = 0;

          var pages = [];

          function addPage() {
            var page = pdfDoc.addPage([pageW, pageH]);
            pages.push(page);
            return page;
          }

          var page = addPage();
          var y = pageH - 60;

          // ── Cover header (page 1 only) ──────────────────────────────
          var today = new Date();
          var dateStr = today.toLocaleDateString("en-GB", {
            day: "2-digit", month: "long", year: "numeric"
          });

          page.drawText("AI-enabled Sales Professional", {
            x: margin, y: y, size: 21, font: fontBold, color: NAVY
          });
          y -= 22;
          page.drawText("Week 1: Your Sales Opportunity Snapshot  ·  " + dateStr, {
            x: margin, y: y, size: 11, font: font, color: MUTED_GRAY
          });
          y -= 14;
          page.drawLine({
            start: { x: margin, y: y },
            end:   { x: pageW - margin, y: y },
            thickness: 1.2,
            color: NAVY
          });
          y -= 30;

          // ── Wrapped text helper (page-break safe, supports **bold**) ──
          function drawWrapped(text, startY, size, fontRef, color, page) {
            var paragraphs = text.split("\n");
            var curY = startY;
            var spaceWidth = fontRef.widthOfTextAtSize(" ", size);

            function ensureRoom() {
              if (curY < FOOTER_RESERVE) {
                page = addPage();
                curY = pageH - 60;
              }
            }

            function drawLine(lineWords) {
              var x = margin;
              for (var i = 0; i < lineWords.length; i++) {
                var wFont = lineWords[i].bold ? fontBold : fontRef;
                page.drawText(lineWords[i].text, { x: x, y: curY, size: size, font: wFont, color: color });
                x += wFont.widthOfTextAtSize(lineWords[i].text, size) + spaceWidth;
              }
              curY -= lineH;
              ensureRoom();
            }

            for (var p = 0; p < paragraphs.length; p++) {
              var paragraph = paragraphs[p];

              if (paragraph === "") {
                curY -= lineH;
                ensureRoom();
                continue;
              }

              // Split on ** markers: even-index segments are normal, odd-index are bold
              var segments = paragraph.split("**");
              var words = [];
              for (var s = 0; s < segments.length; s++) {
                var isBold = (s % 2 === 1);
                var segWords = segments[s].split(" ");
                for (var w = 0; w < segWords.length; w++) {
                  if (segWords[w].length > 0) {
                    words.push({ text: segWords[w], bold: isBold });
                  }
                }
              }

              var lineWords = [];
              var lineWidth = 0;

              for (var i = 0; i < words.length; i++) {
                var wFont = words[i].bold ? fontBold : fontRef;
                var wWidth = wFont.widthOfTextAtSize(words[i].text, size);
                var addWidth = (lineWords.length > 0 ? spaceWidth : 0) + wWidth;

                if (lineWidth + addWidth > maxWidth && lineWords.length > 0) {
                  drawLine(lineWords);
                  lineWords = [];
                  lineWidth = 0;
                  addWidth = wWidth;
                }

                lineWords.push(words[i]);
                lineWidth += addWidth;
              }

              if (lineWords.length > 0) {
                drawLine(lineWords);
              }
            }

            return { page: page, y: curY };
          }

          // ── Simple line-splitter, used for long banner titles and field labels ──
          function splitLines(text, size, fontRef, width) {
            var words = text.split(" ");
            var lines = [];
            var current = "";
            for (var i = 0; i < words.length; i++) {
              var test = current ? current + " " + words[i] : words[i];
              if (fontRef.widthOfTextAtSize(test, size) > width && current) {
                lines.push(current);
                current = words[i];
              } else {
                current = test;
              }
            }
            if (current) lines.push(current);
            return lines;
          }

          // ── Section banner helper (wraps long titles) ───────────────
          function drawSectionBanner(title, page, startY) {
            var titleSize = 12;
            var titleLines = splitLines(title, titleSize, fontBold, maxWidth - 20);
            var titleLineH = 15;
            var bannerH = titleLines.length * titleLineH + 12;
            page.drawRectangle({
              x: margin,
              y: startY - bannerH + 6,
              width: maxWidth,
              height: bannerH,
              color: NAVY
            });
            for (var i = 0; i < titleLines.length; i++) {
              page.drawText(titleLines[i], {
                x: margin + 10,
                y: startY - 10 - (i * titleLineH),
                size: titleSize,
                font: fontBold,
                color: WHITE
              });
            }
            return startY - bannerH - 12;
          }

          // ── Fillable reflection box helper ──────────────────────────
          // Draws a (wrapping) label + bordered multiline text field the learner can
          // type into once the PDF is open in Acrobat/Preview/etc.
          function drawReflectionField(label, page, startY, boxHeight) {
            boxHeight = boxHeight || 110;
            var labelSize = 11;
            var labelLineH = 14;
            var labelLines = splitLines(label, labelSize, fontBold, maxWidth);
            var labelBlockH = labelLines.length * labelLineH;

            // Page-break check: need room for label + box + a little breathing room
            if (startY - labelBlockH - 8 - boxHeight < FOOTER_RESERVE) {
              page = addPage();
              startY = pageH - 60;
            }

            for (var li = 0; li < labelLines.length; li++) {
              page.drawText(labelLines[li], {
                x: margin, y: startY - (li * labelLineH), size: labelSize, font: fontBold, color: NAVY
              });
            }

            var boxTop = startY - labelBlockH + 4;
            var boxY   = boxTop - boxHeight;

            fieldCounter += 1;
            var fieldName = "reflection_" + fieldCounter;
            var textField = form.createTextField(fieldName);
            textField.enableMultiline();
            // addToPage() must run first — it's what creates the field's
            // default appearance (/DA) stream. setFontSize()/setText() edit
            // that stream, so calling them before addToPage throws
            // "No /DA entry found for field".
            textField.addToPage(page, {
              x: margin,
              y: boxY,
              width: maxWidth,
              height: boxHeight,
              borderColor: NAVY_TINT,
              borderWidth: 1,
              backgroundColor: WHITE
            });
            textField.setFontSize(10.5);
            textField.setText("");

            return { page: page, y: boxY - 22 };
          }

          // ── Answer block helper: static prompt label + saved localStorage answer ──
          function drawAnswerBlock(label, response, page, startY) {
            var labelSize = 11;
            var labelLineH = 14;
            var labelLines = splitLines(label, labelSize, fontBold, maxWidth);

            if (startY < FOOTER_RESERVE + 60) {
              page = addPage();
              startY = pageH - 60;
            }

            var curY = startY;
            for (var li = 0; li < labelLines.length; li++) {
              page.drawText(labelLines[li], {
                x: margin, y: curY, size: labelSize, font: fontBold, color: NAVY
              });
              curY -= labelLineH;
            }
            curY -= 4;

            var r = drawWrapped(response, curY, 11.5, font, BODY_GRAY, page);
            return { page: r.page, y: r.y - 18 };
          }

          // ✏️ CONTENT: static text lives here; the answers (resp) come from localStorage above.
          // Each section = banner title + optional intro paragraphs + one or more prompt/answer items.
          // Use **double asterisks** for bold. Use \n for line breaks.
          var sections = [
            {
              title: "Introduction",
              paragraphs: [
                "Throughout this week, you’ve been building a clearer view of where your selling time is most likely to create commercial impact.",
                "You’ve considered:\n•  the evidence supporting your opportunity\n•  the assumptions and uncertainties that matter most\n•  its potential commercial value\n•  what deserves further investigation\n•  where to focus your attention next",
                "Your responses now come together in your Opportunity Snapshot.",
                "It captures your current view of the opportunity, the reasoning behind it and the action you believe it deserves based on what you know today.",
                "Like any opportunity assessment, it can evolve. As new information emerges, you can update your Snapshot."
              ],
              items: []
            },
            {
              title: "Question 1: My chosen opportunity",
              paragraphs: [],
              items: [
                { label: "My chosen opportunity:", resp: q1 }
              ]
            },
            {
              title: "Question 2: My initial evidence-based assessment of my chosen opportunity (before using AI as a thought partner)",
              paragraphs: [
                "Strong opportunity decisions start with strong evidence. Evaluating what is confirmed, assumed or still uncertain helps you avoid overvaluing promising signals and make better-informed decisions about where to invest your selling time."
              ],
              items: [
                { label: "What is the strongest evidence you have for your sales opportunity? The evidence I have the most confidence in is...", resp: q2a },
                { label: "What don’t you know yet? The information that I don’t have yet that could most change my judgement about whether this opportunity deserves more of my time, is...", resp: q2b },
                { label: "Based on my current assessment of the opportunity, my decision is to Pursue/ Investigate/ Nurture/ Deprioritise, and this is the reason...", resp: q2c }
              ]
            },
            {
              title: "Question 3: After using AI as a thought partner, my opportunity evidence-based assessment is…",
              paragraphs: [],
              items: [
                { label: "Strongest evidence: What most strongly supports your confidence in this opportunity?", resp: q3a },
                { label: "Biggest gap: What important information remains unconfirmed?", resp: q3b },
                { label: "AI insight: What did AI help you recognise, question or reconsider?", resp: q3c }
              ]
            },
            {
              title: "Question 4: My opportunity’s commercial value estimate",
              paragraphs: [
                "Evidence tells you how much confidence to place in an opportunity. Commercial potential helps you judge whether it is worth the investment. Consider both to decide where your selling time can create the greatest value."
              ],
              items: [
                { label: "The commercial potential of my opportunity is High/Medium/Low?", resp: q4a },
                { label: "What supports my assessment? The potential deal size and strategic importance suggests...", resp: q4b },
                { label: "What could materially change it? My assessment could change if...", resp: q4c }
              ]
            },
            {
              title: "Question 5: My opportunity’s placement on the Focus Grid",
              paragraphs: [
                "The Focus Grid brings together evidence strength and commercial potential to help you judge how much attention an opportunity deserves. It supports a deliberate choice to pursue, investigate, nurture or deprioritise rather than relying on potential or activity alone."
              ],
              items: [
                { label: "After considering both the current evidence strength and the estimated commercial value of my chosen opportunity, its position on the Focus Grid is Pursue/ Investigate/ Nurture/ Deprioritise", resp: q5 }
              ]
            },
            {
              title: "Question 6: My pipeline competing opportunities evaluation – AI assisted",
              paragraphs: [
                "Commercial value and evidence strength matter, but so does what another investment could achieve, what risks or uncertainties remain and what you’re choosing not to do.",
                "AI can help make those trade-offs visible and challenge inconsistent reasoning. The final judgement remains yours."
              ],
              items: [
                { label: "I used AI as a prioritisation challenger, and this is what happened...", resp: q6 }
              ]
            },
            {
              title: "Question 7: What will I invest time and effort in next?",
              paragraphs: [
                "You have assessed where your chosen opportunity ranks in priority with other opportunities in your pipeline. The next time you spend focused time on the opportunity it is important to have identified the uncertainty or action most likely to strengthen your judgement about what to do next.",
                "AI can help you compare information gaps, challenge your priorities and identify efficient ways to obtain credible evidence. But you remain responsible for deciding which questions deserve attention and how much time to invest."
              ],
              items: [
                { label: "Priority uncertainty - The most important thing I need to establish next is...", resp: q7a },
                { label: "Most efficient next action - The most effective way to obtain this evidence is...", resp: q7b },
                { label: "Decision consequence - If I learn this... I will invest more/less time because...", resp: q7c }
              ]
            },
            {
              title: "NOTES: My AI-enabled focus plan",
              paragraphs: [],
              items: [],
              notesBox: true
            }
          ];

          for (var e = 0; e < sections.length; e++) {
            var sec = sections[e];

            if (y < FOOTER_RESERVE + 90) {
              page = addPage();
              y = pageH - 60;
            }

            y = drawSectionBanner(sec.title, page, y);

            for (var ip = 0; ip < sec.paragraphs.length; ip++) {
              var paraResult = drawWrapped(sec.paragraphs[ip], y, 11, font, BODY_GRAY, page);
              page = paraResult.page;
              y = paraResult.y;
              y -= 8;
            }
            if (sec.paragraphs.length > 0) {
              y -= 6;
            }

            for (var it = 0; it < sec.items.length; it++) {
              var itemResult = drawAnswerBlock(sec.items[it].label, sec.items[it].resp, page, y);
              page = itemResult.page;
              y = itemResult.y;
            }

            // Fillable notes box (free typing, not from localStorage)
            if (sec.notesBox) {
              var notesResult = drawReflectionField("Notes:", page, y, 160);
              page = notesResult.page;
              y = notesResult.y;
            }

            y -= 14;
          }

          // Make sure the typed-in text actually renders when viewed,
          // even in readers that don't auto-generate field appearances.
          form.updateFieldAppearances(font);

          // ── Footer pass: thin rule + "Page X of Y" on every page ───
          var total = pages.length;
          for (var p = 0; p < total; p++) {
            var pg = pages[p];
            pg.drawLine({
              start: { x: margin, y: 46 },
              end:   { x: pageW - margin, y: 46 },
              thickness: 0.75,
              color: NAVY_TINT
            });
            var label = "Page " + (p + 1) + " of " + total;
            var labelSize = 9;
            var labelWidth = font.widthOfTextAtSize(label, labelSize);
            pg.drawText(label, {
              x: pageW - margin - labelWidth,
              y: 32,
              size: labelSize,
              font: font,
              color: MUTED_GRAY
            });
            pg.drawText("AI-enabled Sales Professional  ·  Week 1: Your Sales Opportunity Snapshot", {
              x: margin,
              y: 32,
              size: labelSize,
              font: font,
              color: MUTED_GRAY
            });
          }

          return pdfDoc.save().then(function(pdfBytes) {
            console.log("[LeaderPDF] pdfBytes ready, length:", pdfBytes.length);
            var blob = new Blob([pdfBytes], { type: "application/pdf" });
            var url  = URL.createObjectURL(blob);
            var a    = document.createElement("a");
            a.href     = url;
            a.download = "Change Leadership Session 6 Navigating leading a new team AIM.pdf";
            a.style.display = "none";
            document.body.appendChild(a);
            a.click();
            console.log("[LeaderPDF] download triggered");
            setTimeout(function() {
              document.body.removeChild(a);
              URL.revokeObjectURL(url);
            }, 5000);
          });
        });
      }).catch(function(err) {
        console.error("[LeaderPDF] PDF build error:", err);
      });
    }

    console.log("[LeaderPDF] Script1 invoked, PDFLib defined?", typeof PDFLib !== "undefined");
    if (typeof PDFLib !== "undefined") {
      buildAndDownload();
    } else {
      loadScript(
        "https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.16.0/pdf-lib.min.js",
        function() {
          console.log("[LeaderPDF] pdf-lib loaded from CDN");
          buildAndDownload();
        }
      );
    }
  };
};
window.InitUserScripts();
window.Script1();