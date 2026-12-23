-- Demo accounts all use the password "demo1234".
-- Sign in as demo@margin.blog to try the editor with existing stories.

INSERT OR IGNORE INTO users (id, name, email, password_hash, created_at) VALUES
  ('u_maya', 'Maya Chen', 'maya@margin.blog', 'pbkdf2$100000$/kvy1m7pmx9xsj6etvUD4A==$68AZubwkWMvzzWl+uRY2c8bjJ/J9ejTozVeAFvLOosM=', CAST(strftime('%s','now') AS INTEGER) * 1000 - 86400000 * 120),
  ('u_jonas', 'Jonas Reed', 'jonas@margin.blog', 'pbkdf2$100000$7onW0pw96wRHk5VrOyxTSQ==$JwTX7/JSFkgTeoibDn2xHQFt5vZRhs6qYW76kgijBQ4=', CAST(strftime('%s','now') AS INTEGER) * 1000 - 86400000 * 90),
  ('u_priya', 'Priya Nair', 'priya@margin.blog', 'pbkdf2$100000$1b1eXs4YRWbnNbaQC5HEcg==$jrxI4hedtwlwxAGHXWuMfum1Z0UAir6yF9EyjBWdZqs=', CAST(strftime('%s','now') AS INTEGER) * 1000 - 86400000 * 60),
  ('u_theo', 'Theo Laurent', 'theo@margin.blog', 'pbkdf2$100000$7kHFXSc5ejEi7n8mpZoFZg==$EaGf4ho9mhKhajT0xKeF5TVyi3jNFhHtE/Xq8cuRRLI=', CAST(strftime('%s','now') AS INTEGER) * 1000 - 86400000 * 45),
  ('u_alex', 'Alex Morgan', 'demo@margin.blog', 'pbkdf2$100000$ieCGTUbwMiVlg5s+qs/IPQ==$FmoEkJ2SDU0ske6I/rS0E9z3AfMz2HiYaexk3Ah/wuw=', CAST(strftime('%s','now') AS INTEGER) * 1000 - 86400000 * 20);

INSERT OR IGNORE INTO posts (id, author_id, title, excerpt, content, tags, cover_image, reading_minutes, created_at, updated_at) VALUES
(
  'p_notebook', 'u_maya',
  'The quiet craft of keeping a notebook',
  'A notebook is not a place to store answers. It is a place to notice the questions you keep returning to.',
  'Most notebooks die in January. They start as a promise — a clean page, a new pen, a version of yourself who writes every morning — and by February they are buried under takeaway menus and unopened mail.

The problem is that we treat notebooks like products. We want them to be useful. We want each page to justify the one before it.

I have kept one for eleven years, and the only rule that has survived is this: **write for the version of you who will read it in five years.**

## Lower the bar until it disappears

Some days my entry is three words. *Rain. Long meeting.* Other days it is four pages about a sentence I overheard on the bus. Both count. A notebook is a record of attention, not a performance of insight.

When I stopped trying to make it interesting, it became interesting. The dull entries turned out to be the most revealing. They showed me what I was actually thinking about, rather than what I wished I was thinking about.

> The page does not care whether you are profound. It only cares whether you showed up.

## Three habits that stuck

- **Keep it within reach.** A notebook in a drawer is a diary. A notebook on the table is a tool.
- **Date everything.** Memory is a poor archivist. A date turns a scribble into a coordinate.
- **Reread once a season.** Not to judge. To notice which ideas keep knocking.

## The point is the noticing

Last spring I found a note from four years earlier: *Why do I feel most creative in other people’s kitchens?* I had no memory of writing it. But it was true, and it explained a dozen small choices I had made since.

That is what a notebook gives you. Not a system. Not a brand. Just a thin thread between who you were and who you are becoming. Keep the thread. The rest takes care of itself.',
  '["Writing","Creative Life"]', '/covers/notebook.svg', 4,
  CAST(strftime('%s','now') AS INTEGER) * 1000 - 7200000,
  CAST(strftime('%s','now') AS INTEGER) * 1000 - 7200000
),
(
  'p_walk', 'u_jonas',
  'Why cities feel different at walking speed',
  'At three miles an hour, a city stops being a map and becomes a sequence of small discoveries.',
  'I moved to my neighborhood six years ago and thought I knew it. Then my bike was stolen, and for a month I walked everywhere.

The first thing I noticed was the smell of bread at seven in the morning. I had cycled past that bakery perhaps a thousand times. I had never once smelled it.

A city at walking speed is a different city. On a bike or in a car, the street is a corridor between two points. On foot, it is a place.

## What slows down when you slow down

Walking makes the city legible. You learn which shop opens early, which crossing is a lie, and which stretch of pavement floods after rain. You begin to understand the place as a set of routines, not just buildings.

- You see the same faces. The man who waters the plants outside the dental clinic. The woman who opens the corner shop at six.
- You find the shortcuts that only exist for pedestrians: a passage behind the church, a gate that is always unlocked.
- You notice the light. How it lands on a wall at four o’clock, how it changes in June.

> A neighborhood is not made of addresses. It is made of repetitions.

## The politics of pace

There is something quietly radical about choosing to move more slowly in a city designed for speed. It is a small refusal of the idea that time is only valuable when it is saved.

The irony is that walking is often the fastest way to feel like you have time.

## A small practice

For the next week, take one trip you would normally make by vehicle and walk it instead. Leave ten minutes early. Do not listen to a podcast. Do not count it as exercise.

Just look at what was always there.',
  '["Cities","Culture"]', '/covers/walk.svg', 3,
  CAST(strftime('%s','now') AS INTEGER) * 1000 - 86400000,
  CAST(strftime('%s','now') AS INTEGER) * 1000 - 86400000
),
(
  'p_software', 'u_priya',
  'Building software that can be understood',
  'The most expensive line of code is the one nobody on the team can explain six months later.',
  'We spend a lot of time talking about how fast software can be built. We spend much less time talking about how easily it can be read.

That is strange, because reading is what we actually do with code. We read it to fix a bug, to add a feature, to review a change, to understand why a decision was made. Writing happens once. Reading happens forever.

## Clarity is a feature

Code that is easy to understand is not less ambitious than clever code. It is more ambitious. It asks you to hold the whole system in your head, find the simplest version of an idea, and trust the next person to follow it.

The clearest codebases I have worked in share a few traits:

- **Names describe intent.** A function called `settleInvoice` tells you more than `processData`.
- **Boundaries are visible.** It is obvious where the request ends and the domain logic begins.
- **Decisions leave footprints.** A short comment says *why*, not *what*.

> Simplicity is not the absence of complexity. It is complexity placed in one obvious spot.

## Choose boring shapes

Every clever abstraction has a cost. Someone has to learn it. Someone has to debug it at midnight. Before adding one, ask whether the problem has earned it.

Often the answer is a plain function, a clear type, and a test with a name that reads like a sentence. That is not uninspired. That is respect.

## Write for the next reader

The next reader might be a colleague, or it might be you in eighteen months with less context and a production incident. Either way, they are not inside your head.

Leave them a map.',
  '["Engineering","Design"]', '/covers/software.svg', 4,
  CAST(strftime('%s','now') AS INTEGER) * 1000 - 86400000 * 2 - 3600000,
  CAST(strftime('%s','now') AS INTEGER) * 1000 - 86400000 * 2 - 3600000
),
(
  'p_nothing', 'u_theo',
  'A field guide to doing nothing',
  'Doing nothing is not a reward for finishing your work. It is part of the work.',
  'There is a particular kind of tiredness that comes from spending a whole day being useful and still feeling empty. I know it well. I used to think the cure was a more efficient day.

It was not. The cure was empty space.

## Nothing is not the same as avoidance

Avoidance has a texture. It is restless. You refresh a feed, open a tab, check a message. You are not resting. You are hiding from the thing you are supposed to do.

Doing nothing is different. It is chosen. It has edges.

> Sit somewhere. Do not reach for your phone. Let the first five minutes be boring. Let the next five minutes be yours.

## Three ways to do nothing

- **Stare out of a window.** Ideally a window with something moving outside: leaves, traffic, rain.
- **Take a slow walk with no destination.** The route should be decided at each corner.
- **Make a hot drink and finish it while it is still hot.** Sit down. That is the whole activity.

## The ideas that arrive late

Almost every good idea I have had arrived while I was doing something else. In the shower. On a train. Halfway through a book that had nothing to do with work.

The mind needs slack. It needs time when nothing is being asked of it. That is when the background processes finish their work.

So put a little nothing on your calendar this week. Label it nothing. Guard it like a meeting with someone important.

It is.',
  '["Life","Slow Living"]', '/covers/nothing.svg', 2,
  CAST(strftime('%s','now') AS INTEGER) * 1000 - 86400000 * 3 - 7200000,
  CAST(strftime('%s','now') AS INTEGER) * 1000 - 86400000 * 3 - 7200000
),
(
  'p_ocean', 'u_maya',
  'What the ocean teaches about iteration',
  'The wave does not try to be the last wave. It simply arrives, recedes, and comes back a little different.',
  'I grew up a ten-minute walk from the sea, which means I spent a lot of time watching the same water do the same thing in slightly different ways.

As an adult I have spent a lot of time watching software teams do the same thing. The lessons rhyme more than I expected.

## Every wave is a draft

No single wave is the ocean. Each one is shaped by everything that came before it: the weather, the shoreline, the tide, the wave before. Then it arrives, does its work, and pulls back.

Shipping software works the same way. A release is not a final statement. It is the current shape of an idea, shaped by feedback and the shape of the last release.

- **The first wave is never the best one.** It is only the one that tells you what the shoreline is like.
- **Receding is part of the work.** Deleting a feature, undoing a decision, and simplifying a flows is not failure. It is how the next version gets its form.
- **The tide is slow.** A single wave can look small. The coastline is changed by the ones that keep coming.

## Stop looking for the perfect wave

We often delay shipping because we want the release to be impressive. But the ocean has no ego about it. It throws waves at the shore all day without asking whether each one is worthy.

> Consistency is a more reliable teacher than intensity.

So ship the small thing. Watch what happens. Pull back a little. Come back with a different shape.

## The shoreline is the point

The goal is not a perfect release. The goal is a shoreline that is gradually easier to live on, for the people who use what you make.

Keep arriving.',
  '["Engineering","Life"]', '/covers/ocean.svg', 3,
  CAST(strftime('%s','now') AS INTEGER) * 1000 - 86400000 * 4 - 1800000,
  CAST(strftime('%s','now') AS INTEGER) * 1000 - 86400000 * 4 - 1800000
),
(
  'p_bookstore', 'u_jonas',
  'In praise of the neighborhood bookstore',
  'A good bookshop does not sell you what you came for. It sends you home with something you did not know you needed.',
  'There is a bookshop near my flat that is the size of a small living room. It has one table, three shelves, and a stool by the window. The owner, Ruth, knows what everyone in the neighborhood is reading.

Last month I went in to buy a gift for my niece. I left with a book about mushrooms. I do not know anything about mushrooms. I read the whole thing in two evenings.

## The algorithm does not know Ruth

Online, I am offered more of what I already like. It is efficient, and it is narrowing. Ruth offers me what sits beside what I like, or what she thinks I might be ready for.

- She remembers that I did not finish the novel she recommended in March, and asks why.
- She puts a new translation face-out on the table because she loves it, not because it is trending.
- She lets my niece read the first chapter on the stool while I browse.

> A bookstore is one of the last places where being sold something feels like being given a recommendation by a friend.

## The economics of browsing

I understand why these places close. Rent is high. Margins are thin. We order everything online because it is easier and cheaper.

But convenience has a cost that does not show up at checkout. Every time we buy the exact thing we searched for, we skip the accidental encounter. We lose the shelf we did not plan to look at.

## A small commitment

This month, buy one book from a shop you can walk into. Ask for a recommendation. Take your time. Say thank you on the way out.

If we want these rooms to exist in ten years, they need us in them now.',
  '["Culture","Books"]', '/covers/bookstore.svg', 4,
  CAST(strftime('%s','now') AS INTEGER) * 1000 - 86400000 * 5 - 5400000,
  CAST(strftime('%s','now') AS INTEGER) * 1000 - 86400000 * 5 - 5400000
),
(
  'p_cooking', 'u_priya',
  'Cooking for one, without the loneliness',
  'A proper meal for one person is not a leftover. It is a small, generous act you perform for yourself.',
  'For years, my dinners were an afterthought. A bowl of cereal standing at the counter. Pasta with whatever was in the fridge. Something reheated in the microwave while I answered messages.

I told myself it was efficient. What I really meant was that I did not think a meal for one person was worth the effort.

## The table for one

Then a friend stayed with me for a week and cooked dinner on my tiny stove. She set two places. She put the food on proper plates. She lit a candle, which I found ridiculous and then, ten minutes later, did not.

When she left, I kept one thing: the placemat.

> Cooking for yourself is not practice for a life you will have later. It is the life you have now.

## What changed

I still cook simply. But now I cook on purpose.

- **I make one good thing.** A bowl of dal. A frittata with herbs. Rice with a fried egg and too much spring onion.
- **I use the good plate.** It goes in the dishwasher. That is what it is for.
- **I sit down.** No standing at the counter. No screen if I can help it.

## The loneliness part

The surprising thing is that eating properly made me feel less alone, not more. It turned an evening into an occasion. It made me feel looked after, by myself.

Sometimes I put on a record. Sometimes I text a friend a photo of the food. On Sundays I cook a little extra and deliver a container to the neighbor downstairs.

A table for one can still have a place for others.

Start with one dinner this week. Cook something small. Use the good plate.',
  '["Food","Life"]', '/covers/cooking.svg', 3,
  CAST(strftime('%s','now') AS INTEGER) * 1000 - 86400000 * 6 - 3600000,
  CAST(strftime('%s','now') AS INTEGER) * 1000 - 86400000 * 6 - 3600000
),
(
  'p_letters', 'u_theo',
  'The lost art of writing letters',
  'A letter asks for the one thing a message cannot give: your uninterrupted attention, a few days later.',
  'I found a bundle of letters in my grandmother’s desk last winter. They were from a friend she had known for fifty years. Most of them were about nothing: the weather, a new recipe, a book that had not arrived yet.

I read all of them in one sitting. I have never received a text message that made me feel like that.

## Slow is part of the message

A letter is shaped by distance. You do not know what the other person is doing when they read it, so you write to a version of them that is sitting still. You take time to explain the small things. You tell a story from beginning to end.

The delay is not a flaw. It is the medium.

> A message asks, “What are you doing right now?” A letter asks, “What have you been thinking about lately?”

## How to begin

You do not need special paper. A sheet of printer paper and a pen will do. Here is a simple way to start:

- **Write to one person.** Not “dear reader.” Someone specific, with a name and a kitchen you can picture.
- **Start with something small.** A window, a meal, a walk. Details are what make a letter feel like a visit.
- **Ask a real question.** Not “how are you?” but something you actually want to know.
- **Do not apologize for being late.** Just write.

## The reply will come

It might take a week. It might take a month. When it arrives, it will not buzz in your pocket. It will be waiting in the pile of mail, with your name on it written by hand.

Put the kettle on first.',
  '["Writing","Culture"]', '/covers/letters.svg', 3,
  CAST(strftime('%s','now') AS INTEGER) * 1000 - 86400000 * 7 - 7200000,
  CAST(strftime('%s','now') AS INTEGER) * 1000 - 86400000 * 7 - 7200000
);

INSERT OR IGNORE INTO comments (id, post_id, author_id, content, created_at) VALUES
  ('c_1', 'p_notebook', 'u_jonas', 'The “three words count” idea is going to stay with me. I have abandoned more notebooks than I have finished.', CAST(strftime('%s','now') AS INTEGER) * 1000 - 3600000),
  ('c_2', 'p_notebook', 'u_priya', 'I reread mine every December and it is always the boring entries that bring back the most. Lovely piece, Maya.', CAST(strftime('%s','now') AS INTEGER) * 1000 - 2400000),
  ('c_3', 'p_notebook', 'u_alex', 'Started a fresh page this morning because of this. Thank you.', CAST(strftime('%s','now') AS INTEGER) * 1000 - 1200000),
  ('c_4', 'p_walk', 'u_theo', 'I walked to the market instead of cycling yesterday. Saw three things I had never noticed. You were right.', CAST(strftime('%s','now') AS INTEGER) * 1000 - 43200000),
  ('c_5', 'p_walk', 'u_maya', '“A neighborhood is made of repetitions” — that is going straight into my notebook.', CAST(strftime('%s','now') AS INTEGER) * 1000 - 36000000),
  ('c_6', 'p_software', 'u_jonas', 'The point about reading happening forever and writing happening once is exactly why code review culture matters so much.', CAST(strftime('%s','now') AS INTEGER) * 1000 - 72000000),
  ('c_7', 'p_software', 'u_theo', 'Would love a follow-up on how you decide when an abstraction has been earned.', CAST(strftime('%s','now') AS INTEGER) * 1000 - 64800000),
  ('c_8', 'p_nothing', 'u_priya', 'I put “nothing” on my calendar for tomorrow afternoon. Guarding it like a meeting.', CAST(strftime('%s','now') AS INTEGER) * 1000 - 108000000),
  ('c_9', 'p_ocean', 'u_alex', 'Receding is part of the work. Needed to read that today.', CAST(strftime('%s','now') AS INTEGER) * 1000 - 144000000),
  ('c_10', 'p_bookstore', 'u_maya', 'Ruth sounds wonderful. There is a shop just like this near me and I am going in tomorrow.', CAST(strftime('%s','now') AS INTEGER) * 1000 - 180000000),
  ('c_11', 'p_cooking', 'u_jonas', 'The placemat detail got me. Made myself a proper dinner and sat at the table tonight.', CAST(strftime('%s','now') AS INTEGER) * 1000 - 216000000),
  ('c_12', 'p_letters', 'u_alex', 'I am going to write one this weekend. A real question, no apology for being late.', CAST(strftime('%s','now') AS INTEGER) * 1000 - 252000000);
