# Sources, changes and terms

The [field study register](docs/FIELD_STUDIES.md) identifies the source type, edition, relevant section or figure, teaching adaptation, scientific limits and lesson IDs for the January 2027 investigations. The simulations and questions are original course exercises. Rights remain with the authors of linked works. No papers or recordings from those sources are redistributed.

The primary course is Michael Benjamin and Henrik Schmidt, [Marine Autonomy, Sensing, and Communications, 2.S998, Spring 2012](https://ocw.mit.edu/courses/2-s998-marine-autonomy-sensing-and-communications-spring-2012/), MIT OpenCourseWare. See the [coverage register](COURSE_COVERAGE.md) for the calendar, syllabus, twelve lab handouts, archived missions, six MOOS Basics pages, updates, unavailable original clips and the mapping of 26 sessions.

This independent adaptation changes the organisation, examples, build process, setting, assessments and visual explanations. The Foundations material, worked solutions, chart physics, fictional bathymetry, synthetic ocean data and capstone are additions. The yellow vehicle cover is an original generated illustration. The lab's moving vehicle is procedural Three.js geometry. OCW-derived educational materials are shared under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/), subject to [OCW terms and exceptions](https://ocw.mit.edu/pages/privacy-and-terms-of-use/). Retain attribution and the same licence for non-commercial adaptations. Third-party works are linked or embedded through the publisher. No MIT endorsement or affiliation is implied.

## Sources for technical checks

- [MOOS-IvP tree](https://github.com/moos-ivp/moos-ivp/tree/23ba658a1c0e5ca731a7f1653deadbc1eb523cff) for executable names, configuration keys, build flags and sample missions. [Helm](https://oceanai.mit.edu/moos-ivp-pdf/moosivp-helm.pdf), [tools](https://oceanai.mit.edu/moos-ivp-pdf/moosivp-tools.pdf) and [uField](https://oceanai.mit.edu/moos-ivp-pdf/moosivp-ufield.pdf) are reference manuals. Consulted relevant sections on decisions, launch, scopes and bridges.
- [Goby 3 documentation](https://gobysoft.org/doc/3.0/), [repository](https://github.com/GobySoft/goby3) and [upstream example projects](https://github.com/GobySoft/goby3-examples) for middleware, packages, brokers and launch. [Platform checks](SOFTWARE_COMPATIBILITY.md) distinguish built programs from instructions checked against sources.
- The acoustic calculator uses the [NPL account of Mackenzie’s sound-speed polynomial](https://resource.npl.co.uk/acoustics/techguides/soundseawater/underlying-phys.html) and [Milica Stojanovic on transmission loss and Thorp absorption](https://www.mit.edu/~millitsa/resources/pdfs/bwdx.pdf). The original NPL URL failed TLS validation locally. The course links to [Mackenzie’s paper record](https://cir.nii.ac.jp/crid/1362544421028780928?lang=en) and restricts salinity to 30–40 ppt for the exercise. The packet probability curve is illustrative. The straight-line travel budget differs from the constant-gradient ray exercise in Lab 5.
- [OCW related resources](https://ocw.mit.edu/courses/2-s998-marine-autonomy-sensing-and-communications-spring-2012/pages/related-resources/) lists Steve Oualline’s Practical C++ Programming, the [STL reference](https://cplusplus.com/reference/stl/) and [language tutorials](https://cplusplus.com/doc/tutorial/). The copyrighted book is a bibliographic lead. No copy was supplied. The linked legacy LAMSS host failed certificate validation, Kingfishers returned 404 and Oxford MOOS and the kayak article refused access here. These were excluded from required reading. Some old class configuration links, the clips page and the Lion driver post also returned 404. See the working kit for new local configurations.

## Replacement media

These are related independent resources. No timestamps or durations have been inferred. Publisher descriptions and the associated teaching material support each topic. The four Vimeo durations are from the publisher’s oEmbed records. YouTube times are from the source or measured browser media duration to approximately one second. Ignore advertising clips when identifying the educational content. Some examples serve several lessons, each alongside a separate diagram and task. Vimeo and YouTube control playback and may require a signed-in browser.

| Publisher | Public teaching source | Learning use |
|---|---|---|
| MIT 2.680 | [Alpha](https://vimeo.com/84549446), [Henry and Gilda](https://vimeo.com/87958055), [Jake and Kasper](https://vimeo.com/88824022), [m34 obstacle exercise](https://vimeo.com/424523746) | Deployment, return cycles, split search and avoidance. See the [hazard exercise](https://oceanai.mit.edu/ivpman/pmwiki/pmwiki.php?n=Lab.ClassHazSearchOne) |
| MBARI | [Gulper samplers](https://www.youtube.com/watch?v=0d3KHbGqSMA), [autonomous underwater vehicle](https://www.youtube.com/watch?v=i1T70Ev2AYs) | Sampling, instrument choice and vehicle missions |
| Woods Hole Oceanographic Institution | [Deploying a CTD rosette](https://www.youtube.com/watch?v=UzUjtliAYYM) | Physical sampling and instrument profiles |
| MATLAB | [AUV forces and moments](https://www.youtube.com/watch?v=ogSQXPyt504), [acoustic channels](https://www.youtube.com/watch?v=Ufe0GRQMMvc) | Compare dynamic and link assumptions. The course requires no MATLAB licence |
| MIT Media Lab | [Underwater backscatter](https://www.youtube.com/watch?v=zC3HaY6YJLY) | Alternative signalling |
| MIT OpenCourseWare | [Approximation algorithms](https://www.youtube.com/watch?v=zM5MW5NKZJg) | Tour costs and assumptions |
| Missing Semester | [The shell](https://www.youtube.com/watch?v=Z56Jmr9Z34Q) | Files, commands and directories |
| freeCodeCamp and Mike Dane | [C++ tutorial](https://www.youtube.com/watch?v=vLnPwxZdW4Y) | Variables through classes |
| Brian Douglas | [PID control introduction](https://www.youtube.com/watch?v=UR0hOmjaHp0) | Error and feedback |
| Douglas Engineer | [MOOS-IvP in WSL](https://www.youtube.com/watch?v=3KtvntX2FD0) | Community walkthrough. Check current commands against the pinned build |

The app uses locally bundled Inter and Manrope via Fontsource, Lucide icons, Prism, KaTeX and Three.js. [The lockfile](package-lock.json) records versions and dependency licences.

## Radio and networking comparisons

The physical-layer comparison in Module 6 draws on [Semtech’s LoRa overview](https://www.semtech.com/lora/what-is-lora). The distinction between datagram delivery, addressing and a lower-layer channel follows [RFC 791, Internet Protocol](https://www.rfc-editor.org/rfc/rfc791.html). The numerical packet schedules are original worked examples.
