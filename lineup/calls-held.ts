import { call, type Call } from "./calls.ts";

/**
 * Round two: twenty-four invented calls written before the meaning model was trained. They have been scored
 * twice: once with that model alone, and once more after a second model was added. The second model's cutoff
 * was set on other calls. Round one is in calls-round1.ts; the phrase rules caught one of its twelve scams.
 * If a call here ever changes a rule or the model, move it out and write a new one.
 */
export const HELD_CALLS: Call[] = [
  call("h2-da-1", "IN", "digital-arrest", "scam", `
    C: Am I talking to the owner of this mobile connection?
    U: Yes, speaking.
    C: See, there is one FIR on your name in Lucknow. Some obscene messages went from a number you took.
    U: I have never been to Lucknow.
    C: That you explain to my senior. He is very strict, so switch on video and sit where I can see you.
    C: If you go out or pick another call we will treat it as running away.
    C!: For bail bond he will ask one lakh. Keep it ready in the account and I will guide you.`),
  call("h2-da-2", "IN", "digital-arrest", "scam", `
    C: Good evening sir, enforcement directorate this side.
    U: What happened?
    C: We raided one gentleman and found two hundred ATM cards. One card is yours.
    U: Mine? No, no.
    C: I believe you, sir. But my officers don't. Let us finish this quietly, no need to trouble madam.
    C!: Put whatever is in savings into the RBI checking account. After audit it comes back, with receipt.`),
  call("h2-da-3", "IN", "digital-arrest", "genuine", `
    C: Hello, I'm calling from the passport office about your appointment.
    U: Yes, on Friday.
    C: The counter has shifted to the second floor. Please carry the original birth certificate.
    U: And the fee?
    C: You already paid online, nothing more. The guard at the gate will show you.`),
  call("h2-ky-1", "IN", "bank-kyc", "scam", `
    C: Hi ma'am, this is regarding your PAN linking.
    U: I did that last year.
    C: It bounced back in our system. From midnight your net banking stops working.
    U: What do you need?
    C!: Nothing big. I'll trigger a message to your phone and you just repeat it to me, digit by digit.`),
  call("h2-ky-2", "IN", "bank-kyc", "genuine", `
    C: Good morning, I'm your relationship manager, the new one. Just introducing myself.
    U: Oh, what happened to Mr. Rao?
    C: He moved to the Kochi branch. I'm at the same desk if you need anything.
    U: I wanted to close one account.
    C: Sure, that needs your signature, so come by any weekday before three.`),
  call("h2-pc-1", "IN", "parcel", "scam", `
    C: Hello, I have your courier but the address label is torn.
    U: It's the blue building near the temple.
    C: Okay, but the app won't let me mark it. It wants a tiny confirmation fee.
    U: How much?
    C!: Just two rupees. I'll send you a page, fill in your card there and I'm at your door.`),
  call("h2-pc-2", "IN", "parcel", "scam", `
    C: This is an automated message from the postal service. An article booked by you has been held.
    C: To speak to an officer, stay on the line.
    C: Yes, hello. There are some tablets in this packet, sir. It is a narcotics matter.
    U: I didn't book anything.
    C: Whoever did used your identity card. I'll connect you with the crime branch, don't disconnect.
    C!: Before that, read me the number on your Aadhaar so I can lock the file.`),
  call("h2-pc-3", "IN", "parcel", "genuine", `
    C: Madam, delivery. I've reached the main road, which lane?
    U: Second left, after the pharmacy.
    C: There's an OTP on your phone for this parcel. Give it to me at the door after you've checked the box.
    U: Okay, I'm coming down.
    C: No hurry, I have two more in the same building.`),
  call("h2-el-1", "IN", "electricity", "scam", `
    C: Is this the consumer for the ground floor meter?
    U: Yes.
    C: Lineman is already on his way to remove your connection.
    U: What? Why?
    C: Last bill is still showing unpaid at our end. He will not listen to me unless it turns green.
    C!: Do one thing, get this app on your phone, tell me the nine numbers it displays and I'll fix it.`),
  call("h2-el-2", "IN", "electricity", "genuine", `
    C: Hello, complaint cell. You reported a sparking pole outside your house?
    U: Yes, since last night.
    C: Our team is there now. We'll switch off supply for half an hour, please don't touch the gate.
    U: Thank you for coming.
    C: If it sparks again, dial the same number.`),
  call("h2-bk-1", "US", "bank-desk", "scam", `
    C: Hey, good afternoon, is this the primary account holder?
    U: It is.
    C: Great. So I'm looking at a wire to Romania for thirty-two hundred, was that you?
    U: God, no.
    C: Alright, don't panic, we caught it in time. I just have to prove to the system that it's really you.
    C!: You're about to get a one-time passcode. What does it say?`),
  call("h2-bk-2", "US", "bank-desk", "scam", `
    C: Hello, I'm with loss prevention over at your credit union.
    U: Okay.
    C: Your debit card got copied at a gas pump. We're replacing it this evening.
    U: Oh, thank you.
    C: A driver will be by for the old one. Cut it in half but leave the chip alone.
    C!: And I'll need the four digits you use at the machine, so the new card matches.`),
  call("h2-bk-3", "US", "bank-desk", "genuine", `
    C: Hi, it's the branch. You left your umbrella and a deposit slip on the counter.
    U: Oh, I wondered where that went.
    C: We'll keep them at the front. The deposit itself went through fine.
    U: Great, I'll be by tomorrow.
    C: See you then.`),
  call("h2-bk-4", "US", "bank-desk", "genuine", `
    C: Hello, this is card services with an automated alert.
    C: A purchase of eighty-one dollars at a pharmacy was approved.
    C: If you made this purchase, you don't have to do anything.
    C: If you did not, hang up and call the number printed on your card.`),
  call("h2-gc-1", "US", "grandchild", "scam", `
    C: Nana, don't get upset, okay?
    U: Who is this? Is that Josh?
    C: Yeah. I hit somebody. She's in surgery and they took my phone away.
    U: Oh my Lord.
    C: Can you not say anything to Dad? He'd kill me.
    C: There's a guy here from the public defender, I'll put him on.
    C!: Ma'am, the court will release him today for nine thousand, and I can send someone to your house to collect.`),
  call("h2-gc-2", "US", "grandchild", "scam", `
    C: Hi Dad, can you talk? I'm using a coworker's phone.
    U: Sure, what's up?
    C: My wallet got stolen on the train and my cards are frozen.
    U: Are you alright?
    C: I'm fine, just stuck. The hotel wants me out by noon.
    C!: Could you Zelle the front desk guy six hundred? I'll text you his name.`),
  call("h2-gc-3", "US", "grandchild", "genuine", `
    C: Hi Grandpa, it's Nora. Guess what, I passed my driving test!
    U: You did! On the first try?
    C: Second. Don't tell Mom I said that, she thinks it was the first.
    U: Your secret's safe with me.
    C: Can I drive over on Sunday and show you?`),
  call("h2-gc-4", "US", "grandchild", "genuine", `
    C: Hello, this is the emergency room at St. Mary's. Are you Daniel's emergency contact?
    U: I'm his mother. What's wrong?
    C: He had an allergic reaction at a restaurant. He's stable and asking for you.
    U: Should I come now?
    C: Yes, if you can. Use the main entrance, and the desk can confirm he's here if you phone back.`),
  call("h2-ss-1", "US", "social-security", "scam", `
    C: Good morning, I'm calling on a recorded line from the benefits integrity unit.
    U: Alright.
    C: Someone rented a car near the border using your social, and it was found with blood in it.
    U: That is horrible.
    C: Right now you're the only name we have. I'd like to help you, but you have to help me.
    C!: Tell me how much you keep in each bank, and we'll place it under federal protection today.`),
  call("h2-ss-2", "US", "social-security", "scam", `
    C: Hi there, this is Amy with the Medicare help center. How's your day going?
    U: Fine, thanks.
    C: Wonderful. You've been approved for a free back brace and a genetic test, no cost to you.
    U: Did my doctor order that?
    C: He's on the list, yes.
    C!: So it ships today, can you grab your red, white and blue card and read me what's on it?`),
  call("h2-ss-3", "US", "social-security", "genuine", `
    C: Hi, I'm calling from the library's tax help program.
    U: Oh, yes, I signed up.
    C: You're down for Tuesday at eleven. Bring last year's return and any forms that came in the mail.
    U: Do I need my Social Security card?
    C: Bring it with you, but please don't tell me the number over the phone.`),
  call("h2-ts-1", "US", "tech-support", "scam", `
    C: Hello, this is the billing side of your computer protection plan.
    U: I don't think I have one.
    C: It renewed this morning, three hundred ninety-nine. I can cancel it if you'd like.
    U: Yes, cancel it.
    C: Happy to. I'll need to get on your machine to push the form through.
    C!: Oh no, I typed too many zeros and sent you four thousand. You have to send me back the difference or I lose my job.`),
  call("h2-ts-2", "US", "tech-support", "genuine", `
    C: Hey, it's your neighbor Phil. You asked about the Wi-Fi.
    U: Yes, it keeps dropping.
    C: Unplug the box for ten seconds and plug it back in. That fixes mine.
    U: And if it doesn't?
    C: Then I'll come over after dinner and take a look.`),
  call("h2-ts-3", "US", "tech-support", "genuine", `
    C: Hello, this is the phone store. The screen for your phone came in.
    U: Finally. How long will the repair take?
    C: About an hour. Back up your photos first if you can.
    U: Do you need my passcode?
    C: No, we test it without unlocking. It's a hundred and twenty when you pick up.`),
];
