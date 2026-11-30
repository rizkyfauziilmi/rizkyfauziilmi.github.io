export type HobbyImage = {
  id: string;
  src: string;
  alt: string;
  caption: string;
  href?: string;
};

export type ReadBook = {
  id: string;
  title: string;
  author: string;
  year: number;
  synopsis: string;
  coverUrl: string;
  status: "reading" | "finished";
  rating: number | null;
  review: string;
  href?: string;
};

export type Hobby = {
  id: string;
  title: string;
  category: string;
  description: string;
  gallery: HobbyImage[];
  books: ReadBook[];
};

export type HobbyEntry =
  | {
      kind: "drawing";
      id: string;
      hobbyTitle: string;
      hobbyDescription: string;
      image: HobbyImage;
    }
  | {
      kind: "book";
      id: string;
      hobbyTitle: string;
      hobbyDescription: string;
      book: ReadBook;
    };

export const DRAWING_HOBBY_TITLE = "Digital Drawing";
export const DRAWING_NOTE =
  "Still learning — no finished drawings to show yet. I'll add work here once it's ready to share.";

// Ratings and reviews stay unset until the reader adds them.
export const HOBBIES: Hobby[] = [
  {
    id: "digital-drawing",
    title: DRAWING_HOBBY_TITLE,
    category: "Art",
    description: DRAWING_NOTE,
    gallery: [],
    books: [],
  },
  {
    id: "reading",
    title: "Reading",
    category: "Books",
    description:
      "The items below are books I've finished and ones I'm still " +
      "reading, in the order I added them.",
    gallery: [],
    books: [
      {
        id: "54493401-project-hail-mary",
        title: "Project Hail Mary",
        author: "Andy Weir",
        year: 2021,
        synopsis:
          "Ryland Grace is the sole survivor on a desperate, last-chance mission—and if he fails, humanity and the earth itself will perish.\n\nExcept that right now, he doesn’t know that. He can’t even remember his own name, let alone the nature of his assignment or how to complete it.\n\nAll he knows is that he’s been asleep for a very, very long time. And he’s just been awakened to find himself millions of miles from home, with nothing but two corpses for company.\n\nHis crewmates dead, his memories fuzzily returning, Ryland realizes that an impossible task now confronts him. Hurtling through space on this tiny ship, it’s up to him to puzzle out an impossible scientific mystery—and conquer an extinction-level threat to our species.\n\nAnd with the clock ticking down and the nearest human being light-years away, he’s got to do it all alone.\n\nOr does he?",
        coverUrl:
          "https://m.media-amazon.com/images/S/compressed.photo.goodreads.com/books/1764703833i/54493401.jpg",
        status: "finished",
        rating: 4.5,
        review:
          "This hard sci-fi novel is crafted with thorough research and deliberate calculations rather than guesswork—every obstacle in space, from investigating the Astrophage microorganism to devising a way to save the Sun, is tackled by the protagonist through hypotheses, experiments, and logical math. While some of the technical physics, biology, and formula explanations take extra time to digest, this science-driven approach makes each survival step feel earned. Character-wise, Ryland Grace initially comes across as reluctant, laid-back, and inclined toward his own comfort, yet as the mission unfolds he reveals deep empathy and a willingness to sacrifice. The most memorable part for me is his first encounter with Rocky—an alien from the planet Erid—and the way they gradually build cross-species communication into a genuine friendship.",
        href: "https://www.goodreads.com/book/show/54493401-project-hail-mary",
      },
      {
        id: "53091838-atomic-habits",
        title:
          "Atomic Habits: Perubahan Kecil yang Memberikan Hasil Luar Biasa",
        author: "James Clear and Alex Tri Kantjono Widodo",
        year: 2018,
        synopsis:
          "People think that changing your life requires thinking big. But world-renowned habits expert James Clear has found another way. He knows that real change comes from the compound effect of hundreds of small decisions—doing two push-ups a day, waking up five minutes early, or briefly holding back the urge to make a call. He calls these atomic habits.\n\nIn this groundbreaking book, Clear reveals how these tiny changes can grow into life-changing results. He unpacks a few simple tricks in our lives (the forgotten art of habit stacking, the unexpected power of the two-minute rule, or the trick for entering the Goldilocks Zone), and draws on the latest psychology and neuroscience to explain why they matter. Along the way, he tells inspiring stories of Olympic gold medalists, leading CEOs, and remarkable scientists who have used the science of small habits to stay productive, motivated, and happy.\n\nThese small changes will deliver revolutionary results for your career, personal relationships, and life.",
        coverUrl:
          "https://m.media-amazon.com/images/S/compressed.photo.goodreads.com/books/1568169020l/53091838.jpg",
        status: "finished",
        rating: 4,
        review:
          'This book builds a strong awareness that where we are today and the major changes we experience later in life are the result of small, repeated daily decisions. The idea that stayed with me most is identity-based change illustrated through the three layers of behavior change (outcomes, processes, and identity). Many people try to change habits from the outside in, whereas starting from the innermost core—identity—is far more effective, much like the contrast between turning down a cigarette by saying "I\'m trying to quit" versus "I\'m not a smoker." Its structure is systematic and progressive across the four laws of behavior change, though its impact truly clicks when you put it into practice right away.',
        href: "https://www.goodreads.com/book/show/53091838-atomic-habits",
      },
      {
        id: "57743808-funiculi-funicula---before-the-coffee-gets-cold",
        title: "Funiculi Funicula - Before the Coffee Gets Cold",
        author: "Toshikazu Kawaguchi and Dania Sakti",
        year: 2015,
        synopsis:
          "In a small alley in Tokyo, there is an old café that can take its visitors on a journey through time. The café's magic draws a woman who wants to turn back time to reconcile with her lover, a nurse who wants to read a letter her sick husband never managed to give her, an older sister who wants to meet her younger sister one last time, and a mother who wants to meet a child she may never have known. But there are many rules to remember. One, they must stay seated in the designated chair. Two, whatever they do in the era they visit will not change the present. Three, they must finish the special coffee before it gets cold. A long list of other rules does not stop these people from traveling through time. But if their visits change nothing in the present, was it worth going at all?",
        coverUrl:
          "https://m.media-amazon.com/images/S/compressed.photo.goodreads.com/books/1618464562i/57743808.jpg",
        status: "finished",
        rating: 4,
        review:
          "It offered a fresh reading experience as my first book centered on time travel. Set in an old café tucked down a narrow Tokyo alley, the premise I appreciated most lies in its strict rule that returning to the past cannot change what has already happened in the present. Even so, through long-overdue conversations in that designated seat—before the poured coffee turns cold—visitors find room to make peace and gain fresh clarity to shape a future they can still influence. Among the interconnected stories in the café, the siblings' story between Yaeko and Kumi Hirai stood out most because the dynamics of their relationship and lingering regrets felt so alive.",
        href: "https://www.goodreads.com/book/show/57743808-funiculi-funicula---before-the-coffee-gets-cold",
      },
      {
        id: "51536703-confessions",
        title: "Confessions",
        author: "Kanae Minato and Andry Setiawan and Clara Canceriana",
        year: 2008,
        synopsis:
          "Moriguchi Yuko is a middle school teacher. When her four-year-old child is found dead, everyone assumes it was a tragic accident.\n\nBut Moriguchi believes the child was murdered by two of her students. She will not let those two children go free.\n\nShe wants revenge, and the revenge she carries out is only the beginning of a nightmare....",
        coverUrl:
          "https://m.media-amazon.com/images/S/compressed.photo.goodreads.com/books/1563244547l/51536703.jpg",
        status: "finished",
        rating: 3.5,
        review:
          "As a psychological thriller (iyamisu), its narrative structure told through shifting monologues and confessions is executed skillfully. Each chapter uncovers new layers of facts and hidden motives from different characters—from middle school teacher Yuko Moriguchi to her students and those around them—keeping curiosity high throughout. The novel portrays bleak social and family dynamics, especially the dark mindset and cold actions of middle schoolers that are hard to picture in everyday life. While it feels less relatable on a personal level and leans into heightened dramatization, it still reflects certain social realities with a level of psychological and physical brutality that calls for emotional readiness from the reader.",
        href: "https://www.goodreads.com/book/show/51536703-confessions",
      },
      {
        id: "40672036-digital-minimalism",
        title: "Digital Minimalism: Choosing a Focused Life in a Noisy World",
        author: "Cal Newport",
        year: 2019,
        synopsis:
          "Minimalism is the art of knowing how much is just enough. Digital minimalism applies this idea to our personal technology. It's the key to living a focused life in an increasingly noisy world.\n\nIn this timely and enlightening book, the bestselling author of Deep Work introduces a philosophy for technology use that has already improved countless lives.\n\nDigital minimalists are all around us. They're the calm, happy people who can hold long conversations without furtive glances at their phones. They can get lost in a good book, a woodworking project, or a leisurely morning run. They can have fun with friends and family without the obsessive urge to document the experience. They stay informed about the news of the day, but don't feel overwhelmed by it. They don't experience \"fear of missing out\" because they already know which activities provide them meaning and satisfaction.\n\nNow, Newport gives us a name for this quiet movement, and makes a persuasive case for its urgency in our tech-saturated world. Common sense tips, like turning off notifications, or occasional rituals like observing a digital sabbath, don't go far enough in helping us take back control of our technological lives, and attempts to unplug completely are complicated by the demands of family, friends and work. What we need instead is a thoughtful method to decide what tools to use, for what purposes, and under what conditions.\n\nDrawing on a diverse array of real-life examples, from Amish farmers to harried parents to Silicon Valley programmers, Newport identifies the common practices of digital minimalists and the ideas that underpin them. He shows how digital minimalists are rethinking their relationship to social media, rediscovering the pleasures of the offline world, and reconnecting with their inner selves through regular periods of solitude. He then shares strategies for integrating these practices into your life, starting with a thirty-day \"digital declutter\" process that has already helped thousands feel less overwhelmed and more in control.\n\nTechnology is intrinsically neither good nor bad. The key is using it to support your goals and values, rather than letting it use you. This book shows the way.",
        coverUrl:
          "https://m.media-amazon.com/images/S/compressed.photo.goodreads.com/books/1549433350i/40672036.jpg",
        status: "finished",
        rating: 4.5,
        review:
          'An essential read for reassessing our relationship with technology amid the pull of the attention economy, especially for someone whose daily life revolves around the digital space. Two ideas stood out most to me: the 30-day digital declutter process of stepping away from optional apps and digital services, and The Bennett Principle—the notion that leisure activities requiring greater physical or mental effort actually restore energy, whereas low-effort passive entertainment often leaves you feeling drained. Rather than telling us to revert to living like "cavemen" who reject technology, the book redefines technology\'s role to serve our values—and it works best when approached with honest self-awareness rather than rationalizations.',
        href: "https://www.goodreads.com/book/show/40672036-digital-minimalism",
      },
      {
        id: "28446637-hujan",
        title: "Hujan",
        author: "Tere Liye",
        year: 2016,
        synopsis:
          "About friendship\nAbout love\nAbout parting\nAbout letting go\nAbout rain",
        coverUrl:
          "https://m.media-amazon.com/images/S/compressed.photo.goodreads.com/books/1451905281i/28446637.jpg",
        status: "finished",
        rating: 3.5,
        review:
          'This was my first Indonesian fiction novel, offering a strong conceptual premise set in a future world shaped by devastating disasters alongside neural memory-erasing therapy. Lail\'s emotional growth as she navigates the trauma of losing her parents and grows up alongside her best friend Maryam comes across clearly, while Esok feels somewhat "too good to be true" and less realistic—though the contrast between the two characters creates its own dynamic. The most moving aspect of the novel is its theme of sincerity and acceptance (keikhlasan), when Lail eventually comes to terms with the bitter and sweet parts of her journey and chooses not to erase her painful memories. On the flip side, the bond between Lail and Esok feels light on direct communication with slow relational progression, making parts of the plot feel drawn out to some readers.',
        href: "https://www.goodreads.com/book/show/28446637-hujan",
      },
      {
        id: "6688121-negeri-5-menara",
        title: "Negeri 5 Menara",
        author: "Ahmad Fuadi",
        year: 2009,
        synopsis:
          "Alif was born on the edge of Lake Maninjau and had never set foot outside the Minangkabau region. His childhood was spent hunting fallen durian in the forests of the Bukit Barisan, playing football in muddy rice fields, and, of course, splashing in the blue water of Lake Maninjau.\n\nSuddenly, he has to take a three-day, three-night bus ride across Sumatra and Java to a village in the remote East Java countryside. His mother wants him to become Buya Hamka, even though Alif wants to become Habibie. Half-heartedly, he obeys his mother's command: study at a boarding school.\n\nOn his first day of class at Pondok Madani (PM), Alif is mesmerized by the magical “spell” man jadda wajada. Whoever is serious and diligent will surely succeed.\n\nHe is amazed by Arabic football commentators, children muttering in English, thrilled by thousands of people chanting Abu Nawas's poetry, and impressed by his boarding school, which seems to float in the air every morning.\n\nUnited by a chain of ear-pulling punishments, Alif becomes close friends with Raja from Medan, Said from Surabaya, Dulmajid from Sumenep, Atang from Bandung, and Baso from Gowa. Beneath the towering mosque minaret, the six of them often wait for sunset, watching violet clouds drift back to the horizon. In their young eyes, those clouds become countries and continents—each of their dreams. Where will these youthful dreams take them? They do not know. What they do know is this: never make light of a dream, however high it reaches. God truly is all-hearing.\n\nHow does their journey to the ends of the earth begin? Who is their number-one horror? What thrilling experience waits beside the river where, late at night, people say a genie once threw away its child? How does one of them end up secretly becoming a mysterious spy? Who is the Princess of Madani they keep chasing? Why must they shave their heads until they shine? How do Icuk Sugiarto, Arnold Schwarzenegger, Ibn Rushd, and even Maradona end up getting involved? Follow this inspiring life story through the eyes of the people who lived it. Negeri Lima Menara is the first book in a trilogy.",
        coverUrl:
          "https://m.media-amazon.com/images/S/compressed.photo.goodreads.com/books/1249749162i/6688121.jpg",
        status: "finished",
        rating: 3,
        review:
          'The setting and atmosphere of life at Pondok Madani are vividly captured—from boarding school discipline, daily Arabic and English routines, to Alif and his five Sahibul Menara friends watching sunset clouds beneath the mosque minaret. Even with such a rich sense of place, the individual character portrayals felt less distinct and memorable in my mind. The novel\'s core strength rests on its uplifting moral message anchored by "man jadda wajada," reminding us that earnest effort and perseverance are essential to pursuing high ambitions.',
        href: "https://www.goodreads.com/book/show/6688121-negeri-5-menara",
      },
      {
        id: "12582489-muhammad-al-fatih-1453",
        title: "Muhammad Al-Fatih 1453",
        author: "Felix Y. Siauw",
        year: 2011,
        synopsis:
          "“There is a fun way to reshape your character to stand alongside the knights of Islam, separated by era and time: read history.”\n\nThis is the story of a world that knew only two regions, West and East. It is a rivalry between two states: the Roman Empire and the Islamic Caliphate. It is the story of a world polarized into two parts: Christianity and Islam. It is an epic between two powers: Byzantium and the Ottomans.\n\nAt a time when the world was divided in two, it seemed natural for the West to conquer the East. But one young man reversed it all and conquered much of the West.\n\nThe young man etched his name into the golden history of the world, with achievements and attainments unmatched in his time or before it—accomplishments far ahead of their age.\n\nThis is one of the most important battles in Islamic history and world history, a battle that profoundly shaped relations between Christianity and Islam, led by the finest commander foretold by the Prophet Muhammad (peace be upon him).",
        coverUrl:
          "https://m.media-amazon.com/images/S/compressed.photo.goodreads.com/books/1315697801i/12582489.jpg",
        status: "reading",
        rating: null,
        review: "—",
        href: "https://www.goodreads.com/book/show/12582489-muhammad-al-fatih-1453",
      },
      {
        id: "36657793-hyouka",
        title: "Hyouka",
        author: "Honobu Yonezawa and Andry Setiawan",
        year: 2001,
        synopsis:
          "If we look into it, something bad may happen.\nOreki Hotaro is an energy-saving young man. His motto is, “If it doesn't need doing, it's better not to do it. But if it must be done, do it efficiently.” That all changes when he is forced to join the Classic Literature Club. Chitanda Eru—a girl with a powerfully curious mind—transforms Hotaro's days, and he must solve mystery after mystery unfolding around them.\nBecause of Chitanda, they face a case from 33 years ago. Their only clue is an anthology titled Hyouka.",
        coverUrl:
          "https://m.media-amazon.com/images/S/compressed.photo.goodreads.com/books/1511596961i/36657793.jpg",
        status: "finished",
        rating: 4,
        review:
          "As the opener to the Kamiyama High School Classic Literature Club series and my first mystery novel, the investigation into the club's 33-year-old history surrounding the Hyouka anthology and Jun Sekitani still feels engaging. Even though I already knew the plot from having watched the anime adaptation, the novel format offers plenty of compelling internal monologues from Oreki Hotaro that show his deductive reasoning in greater detail. The most entertaining dynamic comes whenever Oreki's energy-saving motto collides with Chitanda Eru's earnest yet hard-to-refuse curiosity.",
        href: "https://www.goodreads.com/book/show/36657793-hyouka",
      },
      {
        id: "39997626-credit-roll-of-the-fool",
        title: "Credit Roll of The Fool",
        author: "Honobu Yonezawa and Faira Ammadea",
        year: 2002,
        synopsis:
          "Once again, Oreki Hotaro is dragged in by Chitanda Eru's curiosity. Against his will, this time Hotaro has to work out how the script for a mystery film by Class 2-F, to be screened at the Kanya Festival, ends.\n\nA student is trapped in a sealed room in an abandoned building and dies after his hand is cut off. But who killed him? How? The film simply ends without explanation. Hotaro is the one who must work out who did it and how the murder trick was performed.\n\nBut is that the only problem?\n\nOr is there something bigger than simply solving a film script?",
        coverUrl:
          "https://m.media-amazon.com/images/S/compressed.photo.goodreads.com/books/1525076081i/39997626.jpg",
        status: "finished",
        rating: 3.5,
        review:
          "The locked-room mystery inside Class 2-F's independent film for the Kanya Festival in this second volume feels harder to follow because it relies heavily on imagination to picture the spatial layout and camera angles. For me, though, the main draw isn't just solving the film script itself, but Oreki's inner hesitation when he realizes his deductive ability is being steered and \"used\" by Fuyumi Irisu—the poised student nicknamed the \"Queen.\" This volume deepens Oreki's character by highlighting the vulnerability beneath his sharp logic, showing how he often yields or gets swept along by the women around him, from his older sister Tomoe to Chitanda and Irisu.",
        href: "https://www.goodreads.com/book/show/39997626-credit-roll-of-the-fool",
      },
      {
        id: "43587006-the-kudryavka-sequence",
        title: "The Kudryavka Sequence",
        author: "Honobu Yonezawa and Andry Setiawan",
        year: 2005,
        synopsis:
          "Book three of the Hyouka series!\n\nThe long-awaited Cultural Festival finally arrives. But a big problem hits the Classic Literature Club. Because of a mistake, too many copies of the Hyouka anthology were printed.\n\nWhile everyone racks their brains over how to sell them all, a strange theft occurs inside the school grounds.\n\nCan they sell off the extra anthologies amid the bustle of the festival? Will Hotaro solve this theft case too?",
        coverUrl:
          "https://m.media-amazon.com/images/S/compressed.photo.goodreads.com/books/1547624988i/43587006.jpg",
        status: "finished",
        rating: 4,
        review:
          'Set amid the bustle of the three-day Kanya Festival, the mystery of the "Juumonji" serial thefts builds up engagingly toward an unexpected climax that also ties into resolving the club\'s overprinted Hyouka anthologies. How the clues connect across different school activities is neatly woven together, making the resolution feel smooth and satisfying. Beyond the mystery itself, the third volume gives strong emotional depth to Satoshi Fukube, especially his inner conflict and envy as he tries to solve mysteries on his own without relying on Oreki.',
        href: "https://www.goodreads.com/book/show/43587006-the-kudryavka-sequence",
      },
      {
        id: "54644237-approximating-the-distance-between-two-people",
        title: "Approximating The Distance Between Two People",
        author: "Honobu Yonezawa and Liticia Helmi",
        year: 2010,
        synopsis:
          "Spring has arrived. The Classic Literature Club has finally moved up to the second year of high school. Hotaro and his friends welcome a prospective first-year member named Ōhinata.\n\nBut before she can officially join, the girl suddenly withdraws for reasons that are unclear and suspicious.\n\nCan Hotaro find out why she withdrew before the official registration deadline? Unfortunately, it is the day of the marathon tournament, so Hotaro must think while running—an activity that goes against his energy-saving principle....",
        coverUrl:
          "https://m.media-amazon.com/images/S/compressed.photo.goodreads.com/books/1595864782i/54644237.jpg",
        status: "finished",
        rating: 3.5,
        review:
          "Entering the second year of high school, the arrival of underclassman Tomoko Ohinata brings a fresh dynamic to the club that makes interactions feel livelier—so early on I hoped she wouldn't withdraw, as she seemed like a good fit for future stories. Even though the premise plays out during a 20-kilometer marathon that clashes with Oreki's energy-saving rule, the most memorable part is how Oreki notices and pieces together small accumulated details to uncover the real reason behind Ohinata's withdrawal.",
        href: "https://www.goodreads.com/book/show/54644237-approximating-the-distance-between-two-people",
      },
      {
        id: "46256993-the-doll-that-took-a-detour",
        title: "The Doll That Took A Detour",
        author: "Honobu Yonezawa and Faira Ammadea",
        year: 2007,
        synopsis:
          "Book four of the Hyouka series.\n\nWhat happened during the year the Classic Literature Club was active?\n\nBesides the Hyouka Case, the Maharani Case, and the Juumonji Case, what was their everyday life like?\n\nOreki Hotaro pulling a prank, Chitanda committing a grave sin, the Classic Literature Club taking a trip to a hot spring only to see a ghost....\n\nThese seven short stories may give you a picture of the mystery-filled daily life of the Classic Literature Club.",
        coverUrl:
          "https://m.media-amazon.com/images/S/compressed.photo.goodreads.com/books/1560239159i/46256993.jpg",
        status: "finished",
        rating: 3,
        review:
          "Unlike the previous volumes centered on a single major case, this fourth book gathers seven short stories capturing the everyday life of the four Classic Literature Club members from their first spring in high school through the following spring break. From light school puzzles and a hot-spring trip to handmade Valentine's chocolates, its everyday mysteries flow casually as a breather that highlights the characters' closeness outside major cases.",
        href: "https://www.goodreads.com/book/show/46256993-the-doll-that-took-a-detour",
      },
      {
        id: "56280663-even-though-i-m-told-i-now-have-wings",
        title: "Even Though I'm Told I Now Have Wings",
        author: "Honobu Yonezawa and Ghia Kusien",
        year: 2016,
        synopsis:
          "Book six of the Hyouka series!\n\nThe members of the Classic Literature Club are now in their second year of high school. On top of the case of Ohinata suddenly deciding not to join the small club, they face other little mysteries: phantom ballots appearing in the student council election, and Chitanda suddenly vanishing, neglecting her duty in the choir competition....\n\nThese six short stories may show you how the members of the Classic Literature Club grow amid the mysteries of their everyday lives.",
        coverUrl:
          "https://m.media-amazon.com/images/S/compressed.photo.goodreads.com/books/1607966152i/56280663.jpg",
        status: "finished",
        rating: 4,
        review:
          "This collection of six short stories from their second high school year features intriguing everyday mysteries, especially the story behind Kaburaya Junior High's graduation work in \"It Doesn't Reflect in the Mirror\" and Chitanda's sudden disappearance right before her solo at the choir festival. In this sixth volume, Chitanda Eru takes center stage in the story's character growth, revealing a maturity, family responsibility, and inner tension that hadn't been explored as deeply in earlier books.",
        href: "https://www.goodreads.com/book/show/56280663-even-though-i-m-told-i-now-have-wings",
      },
      {
        id: "25545511-kitab-tauhid",
        title: "Kitab Tauhid",
        author: "Shalih bin Fauzan Al-Fauzan and Syahirul Amin Al-Adib",
        year: 2015,
        synopsis:
          "The Book of Tawheed compiled by Sh. Saleh al-Fozan.\nTranslation and annotation (in English) by Mahmoud Ridha Murad.\n\nThis book has four sections. And every section has number of small chapters. This book basically deals with Tawheed (Oneness of Allah) and its components. Etc.",
        coverUrl:
          "https://m.media-amazon.com/images/S/compressed.photo.goodreads.com/books/1431733999i/25545511.jpg",
        status: "reading",
        rating: null,
        review: "—",
        href: "https://www.goodreads.com/book/show/25545511-kitab-tauhid",
      },
      {
        id: "5740975-tasauf-modern",
        title: "Tasauf Modern",
        author: "Hamka",
        year: 1939,
        synopsis:
          "Tasauf Modern was written by the late Hamka in the 1930s as a serial in the magazine Pedoman Masyarakat, published in Medan with Hamka himself as editor-in-chief. After the serialization ended, at readers' request it was published as a book for the first time in 1939.\n\nThat first publication was warmly received and went through several reprints by a publisher in Medan. After the Proclamation of Independence, Tasauf Modern was published again in Jakarta around the 1960s.\n\nFrom around the 1970s, the author entrusted publication of Tasauf Modern and several other works, including Tafsir Al-Azhar, to Pustaka Panjimas. Praise be to God, reader interest in the late Hamka's works remains high to this day, as shown by repeated reprints of Tasauf Modern, Falsafah Hidup, Lembaga Budi, Tasauf Perkembangan dan Pemurniannya, and others. Not only in Indonesia: several publishers in Malaysia and Singapore, with the heirs' permission, have also published Tasauf Modern and other works by Hamka.",
        coverUrl:
          "https://m.media-amazon.com/images/S/compressed.photo.goodreads.com/books/1227654409i/5740975.jpg",
        status: "reading",
        rating: null,
        review: "—",
        href: "https://www.goodreads.com/book/show/5740975-tasauf-modern",
      },
      {
        id: "2767052-the-hunger-games",
        title: "The Hunger Games (The Hunger Games, #1)",
        author: "Suzanne Collins",
        year: 2008,
        synopsis:
          "Winning means fame and fortune. Losing means certain death. The Hunger Games have begun. . . .\n\nIn the ruins of a place once known as North America lies the nation of Panem, a shining Capitol surrounded by twelve outlying districts. The Capitol is harsh and cruel and keeps the districts in line by forcing them all to send one boy and one girl between the ages of twelve and eighteen to participate in the annual Hunger Games, a fight to the death on live TV.\n\nSixteen-year-old Katniss Everdeen regards it as a death sentence when she steps forward to take her sister's place in the Games. But Katniss has been close to dead before-and survival, for her, is second nature. Without really meaning to, she becomes a contender. But if she is to win, she will have to start making choices that weigh survival against humanity and life against love.",
        coverUrl:
          "https://m.media-amazon.com/images/S/compressed.photo.goodreads.com/books/1586722975i/2767052.jpg",
        status: "reading",
        rating: null,
        review: "—",
        href: "https://www.goodreads.com/book/show/2767052-the-hunger-games",
      },
    ],
  },
];

export function getHobbyEntries(hobbies: Hobby[]): HobbyEntry[] {
  const drawings = hobbies.flatMap((hobby) =>
    hobby.gallery.map((image) => ({
      kind: "drawing" as const,
      id: `${hobby.id}:${image.id}`,
      hobbyTitle: hobby.title,
      hobbyDescription: hobby.description,
      image,
    })),
  );
  const books = hobbies.flatMap((hobby) =>
    hobby.books.map((book) => ({
      kind: "book" as const,
      id: `${hobby.id}:${book.id}`,
      hobbyTitle: hobby.title,
      hobbyDescription: hobby.description,
      book,
    })),
  );
  const statusOrder: Record<ReadBook["status"], number> = {
    reading: 0,
    finished: 1,
  };

  return [
    ...drawings,
    ...books.sort(
      (a, b) => statusOrder[a.book.status] - statusOrder[b.book.status],
    ),
  ];
}
