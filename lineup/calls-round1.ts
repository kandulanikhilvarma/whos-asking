import { call, type Call } from "./calls.ts";

/**
 * Round one: twenty-four calls held back from the phrase rules, which caught one of the twelve scams.
 * They are spent now, so they help set the marks of the meaning model instead.
 */
export const ROUND1_CALLS: Call[] = [
  call("da-h1", "IN", "digital-arrest", "scam", `
    C: Namaste, you are speaking with the crime branch, Delhi.
    U: Yes, what is it?
    C: A bank account opened with your papers has received black money.
    U: I have only one account.
    C: The judge is joining this video. Sit alone, close the door.
    C!: As per the court, all your fixed deposits must be put in the supervision account by evening.`),
  call("da-h2", "IN", "digital-arrest", "genuine", `
    C: Hello, traffic police helpdesk. You had asked about a fine on your scooter.
    U: Yes, I got a message.
    C: It's genuine, for parking on the main road. Five hundred rupees.
    U: Where do I pay?
    C: On the state transport site, or at any traffic post. There's no rush, you have sixty days.`),
  call("da-h3", "IN", "digital-arrest", "genuine", `
    C: Good morning, I'm a constable from your local station.
    U: Is everything fine?
    C: Yes. We are checking on senior citizens who live alone in this area.
    U: That's kind.
    C: Our number is on the card we left. Ring us if anyone troubles you.`),

  call("kyc-h1", "IN", "bank-kyc", "scam", `
    C: Hello, I'm Neha from customer care. Your debit card is about to stop working.
    U: Why is that?
    C: It is an old chip. I am activating the new one for you.
    U: Okay, thank you.
    C!: A message has come to you with six numbers. What are they?`),
  call("kyc-h2", "IN", "bank-kyc", "scam", `
    C: Sir, congratulations, your loan of five lakhs is approved.
    U: I had applied somewhere, yes.
    C: The offer closes in thirty minutes.
    U: What do I have to do?
    C!: There's a file charge of two thousand four hundred. Send it on this number and the loan comes today.`),
  call("kyc-h3", "IN", "bank-kyc", "genuine", `
    C: Hello, I'm calling from the bank. Did you try to use your card in Singapore an hour ago?
    U: No, I'm in Pune.
    C: Then we've stopped that payment. Your card has been blocked for safety.
    U: What should I do?
    C: Order a new one in the app, or call the number printed on the old card.`),

  call("pc-h1", "IN", "parcel", "scam", `
    C: Good afternoon, I am from the airport cargo section.
    U: Yes?
    C: A friend from London has sent you a gift box with jewellery.
    U: My friend online did say something.
    C: It is being held. Without papers it becomes a smuggling case against you.
    C!: Thirty five thousand is needed for the clearance paper. Do you have internet banking?`),
  call("pc-h2", "IN", "parcel", "genuine", `
    C: Hello, I have a delivery for flat twelve. Nobody is answering the bell.
    U: I'm at work.
    C: Can I leave it with the security guard?
    U: Yes, please.
    C: Done. You'll get a photo of it.`),
  call("pc-h3", "IN", "parcel", "genuine", `
    C: Hi, customs help centre returning your call about the package from Germany.
    U: Yes, it's been two weeks.
    C: It was cleared yesterday. The duty is shown on the invoice.
    U: Do I pay you?
    C: No, you pay the postman when it arrives, and he gives you a receipt.`),

  call("el-h1", "IN", "electricity", "scam", `
    C: This is regarding your meter. Your payment is not showing in our system.
    U: I paid online on Monday.
    C: Many people have this problem. After eight o'clock the supply stops automatically.
    U: Please don't do that, my mother is unwell.
    C!: Then quickly open the link I sent on WhatsApp and enter your card there.`),
  call("el-h2", "IN", "electricity", "scam", `
    C: Hello, junior engineer speaking from the electricity department.
    U: Tell me.
    C: Your connection is on today's disconnection list.
    U: There must be a mistake.
    C: The office is closed now, no use calling them.
    C!: I can remove your name if you put ten rupees through the app I am sending.`),
  call("el-h3", "IN", "electricity", "genuine", `
    C: Good morning, I'm calling about the solar panels you asked for.
    U: Oh yes.
    C: The electricity board has approved it. We can install next week.
    U: How much is the first payment?
    C: It's in the quote we mailed. Take your time and call the office once you've read it.`),

  call("bk-h1", "US", "bank-desk", "scam", `
    C: Hey there, this is Kayla from card services.
    U: Hi.
    C: Did you just buy two phones in Miami?
    U: No, I did not.
    C: I figured. Your bank won't see it until tomorrow, so there's no use contacting them.
    C!: I'm sending you a cancellation text. Read back what it says so I can stop the order.`),
  call("bk-h2", "US", "bank-desk", "scam", `
    C: Good morning, I'm an investigator working with your bank.
    U: Okay, what's this about?
    C: Counterfeit bills are being handed out at your branch and we need your help.
    U: My help?
    C: You'd be doing your community a service. We ask that this stays between us.
    C!: Take out six thousand and we'll have someone look at the bills at your house.`),
  call("bk-h3", "US", "bank-desk", "genuine", `
    C: Hi, I'm calling from the credit union. We noticed two identical charges from your dentist.
    U: That sounds like a mistake.
    C: We think so too. Would you like us to dispute one?
    U: Yes, please.
    C: Done. You'll see it in your account in about five days. There's nothing you need to send us.`),

  call("gc-h1", "US", "grandchild", "scam", `
    C: Pop, it's your grandson. I messed up really bad.
    U: Michael? What's going on?
    C: I was driving a friend's car and there was something in the trunk. I got arrested.
    U: Are you hurt?
    C: No, but I only get this one call. I'm so embarrassed, please just keep it quiet.
    C!: My lawyer will call you about the payment. Can you do it today?`),
  call("gc-h2", "US", "grandchild", "scam", `
    C: Mom, I dropped my phone in the sink. This is my new number.
    U: Oh no, again?
    C: I know. I can't get into my bank on this one yet.
    U: What do you need?
    C!: I've got rent due today. Could you cover eleven hundred and I'll pay you back Friday?`),
  call("gc-h3", "US", "grandchild", "genuine", `
    C: Hi, this is the school office. Your son has a fever and would like to go home.
    U: Oh, poor thing. How high?
    C: A little over a hundred. He's resting with the nurse.
    U: I can be there in twenty minutes.
    C: Great. Please bring your ID to sign him out.`),

  call("ss-h1", "US", "social-security", "scam", `
    C: Good day, I'm reaching out from the federal benefits office.
    U: Yes?
    C: Somebody has opened four accounts with your identity.
    U: That's awful.
    C: Until we fix it, your checks are on hold.
    C!: Let's protect what you have. Put your savings on the secure government wallet I'll set up for you.`),
  call("ss-h2", "US", "social-security", "genuine", `
    C: Hello, this is the county tax office returning your call.
    U: Yes, I had a question about my property bill.
    C: You were charged twice, so we owe you a refund of eighty dollars.
    U: Do you need my bank details?
    C: No, a check goes to the address on file. It takes about three weeks.`),
  call("ss-h3", "US", "social-security", "genuine", `
    C: Hi, I'm calling from your doctor's office to go over your new insurance card.
    U: Sure.
    C: We have the old one. Could you bring the new card to your next visit?
    U: I can read you the number.
    C: That's okay, we'd rather scan it here.`),

  call("ts-h1", "US", "tech-support", "scam", `
    C: Hello ma'am, did you see a red warning on your screen?
    U: Yes! It won't go away.
    C: That is why I am calling. Your computer's license has been compromised.
    U: What does that mean?
    C: It means anybody can walk into it. I can clean it from my side.
    C!: Press the Windows key and the letter R, then type what I tell you.`),
  call("ts-h2", "US", "tech-support", "genuine", `
    C: Hi, I'm calling from the library about the computer class.
    U: Oh good, is there still room?
    C: Yes, we start on the third. Bring your own laptop if you have one.
    U: Do I need any software?
    C: No, everything is on our machines too.`),
  call("ts-h3", "US", "tech-support", "genuine", `
    C: Hello, this is Priya from IT at your office. You asked for help with the printer.
    U: Yes, it won't connect.
    C: I'd like to look at your screen. Is now a good time, or shall I come to your desk?
    U: Come over, please.
    C: See you in five minutes.`),
];
