import { Layout } from '@/components/layout/Layout';
import { DoneCard } from '@/components/ui/DoneCard';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

interface FAQSection {
  title: string;
  items: { question: string; answer: string }[];
}

const faqSections: FAQSection[] = [
  {
    title: 'Getting Started',
    items: [
      {
        question: 'What is Done?',
        answer:
          'Done is a social platform for personal growth where you publicly commit to challenges, share your progress, and let the community verify your success. It combines public accountability, social proof, and reputation building to help you stay consistent with your goals.',
      },
      {
        question: 'How do I create my first challenge?',
        answer:
          'Click the + button in the navigation bar and select "Challenge." Fill in your challenge title, description, duration (1-180 days), category, and how you plan to prove completion. Once submitted, the community will vote for 24 hours on whether your challenge is fair and valid.',
      },
      {
        question: 'Can I join challenges created by others?',
        answer:
          'Yes! Once a challenge is approved by the community (status: Active), anyone can commit to it. Click "Commit to Challenge" to start. You\'ll then be able to post updates and submit your own proof when the time comes.',
      },
      {
        question: 'What happens after I join a challenge?',
        answer:
          'After committing, the challenge appears on your profile. Post regular updates to share your journey with the community. When you complete the challenge, submit your final proof for community verification.',
      },
      {
        question: 'Is my profile public?',
        answer:
          'Yes, your profile showing your username, bio, karma, and challenge history is visible to everyone. This transparency is what makes Done powerful - it creates real accountability. Your email and other private data remain hidden.',
      },
    ],
  },
  {
    title: 'Challenges & Progress',
    items: [
      {
        question: 'How do challenges work?',
        answer:
          'You create a challenge with a title, description, duration (1-180 days), and how you plan to prove completion. The community votes for 24 hours on whether your challenge is fair and valid. If approved, you begin! During the challenge, post updates to share your journey. At the end, submit your final proof and the community verifies your success.',
      },
      {
        question: 'How do I post updates during a challenge?',
        answer:
          'Click the + button and select "Update." Choose the challenge you want to update, write your thoughts, and optionally add a photo or YouTube video. Updates don\'t affect your challenge status - they\'re just to share your journey and get support from the community.',
      },
      {
        question: 'What counts as proof?',
        answer:
          'Proof depends on your challenge. For fitness goals, it might be GPS data or photos. For learning challenges, maybe a video of you speaking a new language. For quitting habits, medical tests or app data. You define your proof method when creating the challenge, and the community verifies it.',
      },
      {
        question: 'What happens if I fail a challenge?',
        answer:
          'Failure is part of growth. If you don\'t complete a challenge or your proof is rejected by the community, you lose some karma points. But don\'t let that stop you - learn from it and try again. Many successful people on Done failed multiple times before succeeding.',
      },
      {
        question: 'Can I abandon a challenge after committing?',
        answer:
          'Once you commit to a challenge, there\'s no way to abandon it - that\'s the point! This creates real accountability. You either complete it and earn karma, or fail and lose karma. Think carefully before committing.',
      },
    ],
  },
  {
    title: 'Karma & Reputation',
    items: [
      {
        question: 'What is karma and how do I earn it?',
        answer:
          'Karma is your reputation score. You earn karma by successfully completing challenges. The reward is calculated based on the challenge duration (1-5 karma per day). Higher karma shows you\'re committed and reliable. You can lose karma if you fail challenges you committed to.',
      },
      {
        question: 'How is karma calculated?',
        answer:
          'Karma rewards are set when creating a challenge: duration × karma per day (1-5). A 30-day challenge at 2 karma/day = 60 karma. Harder challenges typically offer more karma per day to reflect the difficulty.',
      },
      {
        question: 'Can I lose karma?',
        answer:
          'Yes, if you fail a challenge you committed to or if your final proof is rejected by the community, you lose karma. The amount depends on the challenge\'s karma reward. This creates real stakes for your commitments.',
      },
      {
        question: 'Why does karma matter?',
        answer:
          'Karma represents your track record of following through on commitments. High karma users are seen as reliable and trustworthy. It may unlock future features like creating official challenges or mentoring others.',
      },
      {
        question: 'How does voting work?',
        answer:
          'When someone creates a new challenge, the community has 24 hours to vote on whether it\'s fair, achievable, and valid. If more people upvote than downvote, the challenge becomes active. You can\'t vote on your own challenges, and each person gets one vote per challenge.',
      },
    ],
  },
  {
    title: 'What\'s to Come',
    items: [
      {
        question: 'What new features are coming soon?',
        answer:
          'We\'re working on exciting features including: direct messaging between users, challenge teams where groups can tackle challenges together, achievement badges for milestones, and improved search with filters for finding the perfect challenge.',
      },
      {
        question: 'Will there be official challenges?',
        answer:
          'Yes! We plan to introduce verified "Official Challenges" created by Done or partnered organizations. These will have special badges and potentially higher karma rewards.',
      },
      {
        question: 'Are streaks coming to Done?',
        answer:
          'Absolutely! We\'re developing a streak system to track consecutive days of updates and challenge completions. Streaks will come with special rewards and profile badges.',
      },
      {
        question: 'Will Done have a mobile app?',
        answer:
          'A native mobile app for iOS and Android is on our roadmap. For now, Done works great on mobile browsers and can be added to your home screen for an app-like experience.',
      },
      {
        question: 'What makes Done different from other habit apps?',
        answer:
          'Unlike private habit trackers, Done is social and verification-based. Your commitments are public, your progress is visible, and your success is validated by the community. This combination of social pressure, support, and reputation creates stronger motivation to follow through.',
      },
    ],
  },
];

const FAQ = () => {
  return (
    <Layout>
      <div className="container max-w-2xl mx-auto px-4">
        <div className="mb-6">
          <h1 className="text-2xl font-bold mb-1">Frequently Asked Questions</h1>
          <p className="text-muted-foreground text-sm">
            Everything you need to know about Done
          </p>
        </div>

        {faqSections.map((section, sectionIndex) => (
          <div key={sectionIndex} className={sectionIndex > 0 ? 'mt-8' : ''}>
            <h2 className="text-lg font-semibold mb-3 text-foreground">{section.title}</h2>
            <DoneCard hover={false}>
              <Accordion type="single" collapsible className="w-full">
                {section.items.map((item, itemIndex) => (
                  <AccordionItem 
                    key={itemIndex} 
                    value={`section-${sectionIndex}-item-${itemIndex}`}
                    className={itemIndex === section.items.length - 1 ? 'border-b-0' : ''}
                  >
                    <AccordionTrigger className="text-left font-medium">
                      {item.question}
                    </AccordionTrigger>
                    <AccordionContent className="text-muted-foreground">
                      {item.answer}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </DoneCard>
          </div>
        ))}

        {/* Contact Section */}
        <DoneCard className="mt-8 text-center" hover={false}>
          <h3 className="font-semibold mb-2">Still have questions?</h3>
          <p className="text-sm text-muted-foreground mb-4">
            We're here to help! Reach out to our support team.
          </p>
          <a
            href="mailto:support@done.app"
            className="text-sm font-medium text-primary hover:underline"
          >
            support@done.app
          </a>
        </DoneCard>
      </div>
    </Layout>
  );
};

export default FAQ;
