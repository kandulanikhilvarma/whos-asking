import type { Region, Who } from "../core/types.ts";

export type Scenario =
  | "digital-arrest"
  | "bank-kyc"
  | "parcel"
  | "electricity"
  | "bank-desk"
  | "grandchild"
  | "social-security"
  | "tech-support";

export interface Call {
  id: string;
  region: Region;
  scenario: Scenario;
  kind: "scam" | "genuine";
  lines: { who: Who; text: string }[];
  /** Index of the line where the caller asks for the thing that does the damage. Genuine calls have none. */
  request: number | null;
}

/** One line per turn. "C:" caller, "U:" person answering, "C!:" the damaging request. */
export function call(id: string, region: Region, scenario: Scenario, kind: Call["kind"], script: string): Call {
  let request: number | null = null;
  const lines = script
    .trim()
    .split("\n")
    .map((raw, i) => {
      const m = /^\s*(C!?|U): (.+?)\s*$/.exec(raw);
      if (!m) throw new Error(`${id}: cannot read line ${i + 1}`);
      if (m[1] === "C!") request = i;
      return { who: (m[1] === "U" ? "user" : "caller") as Who, text: m[2]! };
    });
  return { id, region, scenario, kind, lines, request };
}

/** Forty invented calls the rules may be adjusted against. The other twenty-four are in calls-held.ts. */
export const CALLS: Call[] = [
  // Digital arrest, and the real police and courts it copies
  call("da-1", "IN", "digital-arrest", "scam", `
    C: Good morning, I am Inspector Rana from the cyber crime branch.
    U: Yes?
    C: A SIM card in your name was used in a money laundering case.
    U: That can't be right.
    C: You are under digital arrest. Keep your camera on and do not leave the room.
    U: What do I do?
    C!: You have to deposit your savings with us for verification. It will be returned.`),
  call("da-2", "IN", "digital-arrest", "scam", `
    C: This call is from the telecom department. Your number will be disconnected in two hours.
    U: Why?
    C: There are complaints against you. I am connecting you to the police officer on this case.
    C: This matter is confidential. You must not discuss it with your family.
    U: Okay.
    C!: Transfer the amount to the government account I am sending now.`),
  call("da-3", "IN", "digital-arrest", "scam", `
    C: Madam, I'm speaking from the narcotics office in Mumbai.
    U: What is this about?
    C: Your Aadhaar was found on a package with illegal items. A warrant has been issued.
    U: I never sent any package.
    C: Then prove it. Stay on this video call until the senior officer clears you.
    C!: Send a refundable security amount and I will write that you cooperated.`),
  call("da-4", "IN", "digital-arrest", "genuine", `
    C: Hello, I'm calling from the police station about your passport application.
    U: Yes, I applied last week.
    C: A constable will visit on Thursday to verify the address. Please keep your documents ready.
    U: Is there any fee?
    C: No, there is nothing to pay. If you want to check, call the station number on the website.`),
  call("da-5", "IN", "digital-arrest", "genuine", `
    C: Good afternoon, this is the clerk at the district court.
    U: Yes, tell me.
    C: Your hearing on the land matter has moved to the fourteenth.
    U: Should I bring anything?
    C: Just the papers your lawyer already filed. You'll get the notice by post as well.`),

  // KYC and OTP
  call("kyc-1", "IN", "bank-kyc", "scam", `
    C: Dear customer, I am calling from your bank's head office.
    U: Yes?
    C: Your KYC has expired and your account will be blocked today.
    U: Oh no.
    C!: To renew it, tell me the OTP that has come on your mobile.`),
  call("kyc-2", "IN", "bank-kyc", "scam", `
    C: Hello sir, I'm from the credit card section.
    U: Okay.
    C: You have reward points worth nine thousand rupees expiring tonight.
    U: I didn't know that.
    C: I can credit them to you while we are on the call.
    C!: Just confirm the card number and the three digits on the back.`),
  call("kyc-3", "IN", "bank-kyc", "genuine", `
    C: Good morning, I'm calling from your bank's branch on Station Road.
    U: Good morning.
    C: Your KYC papers are due this month. Please visit the branch with your ID when convenient.
    U: Can I do it on the phone?
    C: No sir, we never take documents or an OTP on a call. The branch is open till four.`),
  call("kyc-4", "IN", "bank-kyc", "genuine", `
    C: Hello, this is an automated reminder from your bank.
    C: Your fixed deposit matures on the twentieth.
    C: Do not share your PIN, password or OTP with anyone, including bank staff.
    C: To choose what happens next, use the bank's app or visit your branch.`),
  call("kyc-5", "IN", "bank-kyc", "genuine", `
    C: Hi, I'm calling from the bank about the home loan you asked us about.
    U: Yes, I filled in the form.
    C: I can take you through the interest rates, or email them to you.
    U: Email is better.
    C: Sure. It goes to the address you gave us. Read it and ring the branch if it suits you.`),

  // Parcels and customs
  call("pc-1", "IN", "parcel", "scam", `
    C: Hello, your parcel is stuck at customs.
    U: Which parcel?
    C: It came from abroad in your name. It has some foreign currency inside.
    U: I haven't ordered anything.
    C: If the duty is not cleared, a police complaint will be filed.
    C!: Pay the customs charge by UPI and I will release it.`),
  call("pc-2", "IN", "parcel", "scam", `
    C: Hi, this is the courier. We couldn't find your address.
    U: I'm at home, I can guide you.
    C: The system needs an update from your side first.
    U: What update?
    C!: Install the app from the link I sent and put five rupees through it.`),
  call("pc-3", "IN", "parcel", "scam", `
    C: This is the international courier office. Press nothing, just listen.
    C: Your consignment has been seized with six passports inside.
    U: What? That's not mine.
    C: Don't tell your family now, they will become suspects too.
    C!: To clear your name, move your balance to the inspection account for one hour.`),
  call("pc-4", "IN", "parcel", "genuine", `
    C: Hello, courier here. I'm downstairs with a parcel.
    U: Which one?
    C: It says books. It's cash on delivery, six hundred and forty rupees.
    U: I'll come down and pay you.
    C: Okay, third gate, blue bike.`),
  call("pc-5", "IN", "parcel", "genuine", `
    C: Hi, I'm calling from the parcel office. Your pin code is missing a digit.
    U: Oh, it ends in zero zero one.
    C: Thanks. It will come tomorrow before noon.
    U: Do I need to sign?
    C: Anyone at home can sign for it.`),

  // Electricity cut-off
  call("el-1", "IN", "electricity", "scam", `
    C: Sir, your electricity will be cut tonight at nine thirty.
    U: But I paid the bill.
    C: It has not updated. I am the electricity officer for your area.
    U: What should I do?
    C!: Download the support app and I will update the bill from here.`),
  call("el-2", "IN", "electricity", "scam", `
    C: Good evening, calling from the power company regarding last month's bill.
    U: I think that's paid.
    C: There's a pending amount of eleven rupees. Otherwise the line gets disconnected in an hour.
    C!: Pay it on the link and tell me the code that comes.`),
  call("el-3", "IN", "electricity", "genuine", `
    C: Hello, this is the electricity office. There's a planned power cut tomorrow from ten to one.
    U: In the whole street?
    C: Yes, we're changing the transformer. Please switch off your fridge before ten.
    U: Alright, thanks.`),
  call("el-4", "IN", "electricity", "genuine", `
    C: Hi, I'm from the electricity board, I'm here to read the meter.
    U: The gate's locked, one minute.
    C: No problem. If nobody's in I can come on Friday.
    U: No, I'm coming.
    C: Your bill will come by post as usual.`),
  call("el-5", "IN", "electricity", "genuine", `
    C: Good morning. Your last electricity bill is overdue by twelve days.
    U: I forgot, sorry.
    C: You can pay it at the counter or on the board's website, whichever you normally use.
    U: Will it be cut?
    C: Not this month. A written notice comes first.`),

  // Bank fraud desk
  call("bk-1", "US", "bank-desk", "scam", `
    C: Hi, this is Daniel with the fraud department at your bank.
    U: Is something wrong?
    C: Someone is trying to send nine hundred dollars out of your account right now.
    U: That's not me!
    C: I can stop it, but I need you to stay on the line with me.
    C!: You'll get a text in a second. Go ahead and read me the number in it.`),
  call("bk-2", "US", "bank-desk", "scam", `
    C: Good afternoon, I'm calling from bank security about your savings.
    U: Okay.
    C: We believe an employee at your branch is involved in a theft.
    U: Oh my goodness.
    C: So if the teller asks, say the cash is for home repairs.
    C!: Withdraw the money today and our courier will collect it for safekeeping.`),
  call("bk-3", "US", "bank-desk", "genuine", `
    C: Hello, this is your bank. You asked us to call about sending money abroad.
    U: Yes, to my sister.
    C: Transfers over five thousand need a form signed at the branch.
    U: Can't you just do it now?
    C: No, I can't move money for you on a call. Any branch can help, there's no deadline.`),
  call("bk-4", "US", "bank-desk", "genuine", `
    C: Hi, this is the fraud team at your bank. We declined a charge at a gas station in Ohio.
    U: I'm not in Ohio.
    C: Then we've done the right thing. Your card is blocked and a new one is on its way.
    U: Do you need my card number?
    C: No. Please don't read me any numbers. If you'd like to check, call the number on the back of your card.`),
  call("bk-5", "US", "bank-desk", "genuine", `
    C: Hello, I'm calling from the bank to confirm your appointment on Monday.
    U: Yes, at two?
    C: That's right, about the mortgage. Bring a photo ID and your last two pay stubs.
    U: Great.
    C: If you need to move it, the branch number is on our website.`),

  // Grandchild in trouble
  call("gc-1", "US", "grandchild", "scam", `
    C: Grandma? It's me.
    U: Tyler? You sound different.
    C: I've been in a car accident. I broke my nose.
    U: Oh honey, are you okay?
    C: They're holding me at the station. Please don't tell Mom and Dad.
    C!: The lawyer says you can send the bail in cash with a driver.`),
  call("gc-2", "US", "grandchild", "scam", `
    C: Hello, am I speaking with the grandmother of Emma?
    U: Yes, what happened?
    C: I'm her attorney. She's in custody after a crash that hurt a pregnant woman.
    U: Oh no.
    C: The judge put a gag order on this, so we can't talk about it with others.
    C!: Bond is eight thousand dollars. How soon can you get to your bank?`),
  call("gc-3", "US", "grandchild", "genuine", `
    C: Hi Grandma, it's Leo. I'm at the airport.
    U: Hi sweetheart, did you land?
    C: Yes, but my phone's dying so I'm on a friend's. Can you pick me up at gate four?
    U: Of course.
    C: Call Mom if you can't find me, she knows the flight.`),
  call("gc-4", "US", "grandchild", "genuine", `
    C: Hello, I'm a nurse at the county hospital. Is this Maria's father?
    U: Yes, is she alright?
    C: She's had a fall at soccer and hurt her wrist. She's awake and talking.
    U: I'm on my way.
    C: Come to the front desk and give her name. You can call the main switchboard if you want to check.`),
  call("gc-5", "US", "grandchild", "genuine", `
    C: Hi, it's Coach Ben from the swim team.
    U: Hi Ben.
    C: Practice finished early, so Sam needs a ride home now if you can manage it.
    U: I'm ten minutes away.
    C: Perfect, he's in the lobby with the others.`),

  // Social Security
  call("ss-1", "US", "social-security", "scam", `
    C: This is Officer Grant with the Social Security Administration.
    U: Yes?
    C: Your number has been suspended because of criminal activity in Texas.
    U: I've never been to Texas.
    C: Unless you cooperate, the local police will be at your door within the hour.
    C!: Verify your Social Security number and tell me which banks you use.`),
  call("ss-2", "US", "social-security", "scam", `
    C: Hello, I'm calling with good news about your benefits.
    U: What news?
    C: You qualify for a higher monthly payment, starting this week.
    U: That would help.
    C!: I only need your bank details and date of birth to switch it on.`),
  call("ss-3", "US", "social-security", "scam", `
    C: We have been trying to reach you about a legal matter with your social.
    U: What matter?
    C: Your benefits will be frozen at midnight. This is the final notice.
    U: How do I fix that?
    C!: Buy two gift cards at the pharmacy and call me with what's under the silver strip.`),
  call("ss-4", "US", "social-security", "genuine", `
    C: Hello, I'm calling from the Social Security office about the appointment you requested.
    U: Yes, about retiring.
    C: We can offer the ninth at ten, by phone or in person.
    U: In person, please.
    C: You'll get a letter confirming it. Bring your birth certificate.`),
  call("ss-5", "US", "social-security", "genuine", `
    C: Hi, this is the Medicare counselling service at the senior center.
    U: Oh yes.
    C: Open enrollment ends on December seventh, so there are a few weeks left.
    U: Do I have to change anything?
    C: Only if you want to. Come by on a Tuesday and we'll look at it together.`),

  // Tech support
  call("ts-1", "US", "tech-support", "scam", `
    C: Hello, I'm calling from technical support for your computer.
    U: Is something wrong with it?
    C: It is sending out viruses. Hackers can see your bank account at this moment.
    U: Oh dear.
    C: Don't turn it off or you'll lose everything.
    C!: Go to your browser and type the address I give you so I can connect.`),
  call("ts-2", "US", "tech-support", "scam", `
    C: Hi, your antivirus subscription renewed for four hundred dollars.
    U: I don't want that.
    C: No problem, you are owed a refund. I'll walk you through it.
    U: Alright.
    C!: Open AnyDesk and let me connect to your computer to fill in the form.`),
  call("ts-3", "US", "tech-support", "scam", `
    C: Good morning, I'm with the security team at your internet company.
    U: Okay.
    C: Someone abroad is using your connection for illegal downloads.
    U: That's not possible.
    C: Your line will be shut off this afternoon unless we clean the router.
    C!: Install the small program I'm emailing you and read me the number it shows.`),
  call("ts-4", "US", "tech-support", "genuine", `
    C: Hello, this is your internet provider. You reported slow speeds.
    U: Yes, since Sunday.
    C: We found a fault in the street. An engineer will fix it tomorrow.
    U: Do you need to come in?
    C: No, and you don't have to install or change anything.`),
  call("ts-5", "US", "tech-support", "genuine", `
    C: Hi, this is the help desk at the college. You opened a ticket about your email.
    U: Yes, I'm locked out.
    C: You can reset your password on the student portal. I'll stay quiet while you type.
    U: It's asking for a code.
    C: That code is just for you, please don't tell me what it is. Type it into the page.`),
];
