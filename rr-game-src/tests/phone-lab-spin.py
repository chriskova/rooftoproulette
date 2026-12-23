# Real-phone spin test for Google's Firebase Test Lab (shuts down 30 Sep 2027). Run in Cloud Shell on the rooftop-roulette project:
#   python3 phone-lab-spin.py > spin.json
#   gcloud firebase test android run --type robo --app <build>.aab --robo-script spin.json --timeout 100s \
#     --device model=y2q,version=33 --device model=a31,version=31 --results-dir <name>
# It opens a practice crawl, spins once and logs the visit. Frame timings for the spin are in each phone's logcat,
# after the "RRMARK spin1" line: "Janky frames" and "50th percentile" (16 ms or less is 60 a second).
# Cost: real phones are free for 30 minutes a day, then US$5 an hour per phone. Keep runs short.
# Build 127, 23 Dec 2026: S20+ 2.8% slow frames, 7 ms typical. A31 73% slow, 25 ms typical.
import json
c=lambda i:{"eventType":"VIEW_CLICKED","optional":True,"elementDescriptors":[{"resourceId":i}]}
w=lambda ms:{"eventType":"DELAYED_MESSAGE_POSTED","delayTime":ms}
a=lambda s:{"eventType":"ADB_SHELL_COMMAND","optional":True,"command":s}
t=lambda n:{"eventType":"TAKE_SCREENSHOT","screenshotName":n}
P="com.rooftoproulette.app"
print(json.dumps([w(4000),c("introSkip"),w(2500),c("newGame"),w(1500),c("fpDemo"),w(5000),c("mvGo"),w(4000),
 a("dumpsys gfxinfo "+P+" reset"),t("before"),a("log -t RRMARK spin1"),a("input swipe 540 1350 540 750 90"),w(9000),
 a("log -t RRMARK spin1end"),a("dumpsys gfxinfo "+P),t("after"),c("dWalk"),w(6000),t("at"),{"eventType":"TERMINATE_CRAWL"}]))
