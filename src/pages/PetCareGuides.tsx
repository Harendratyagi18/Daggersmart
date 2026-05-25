import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dog, Cat, Utensils, Scissors, Heart, Thermometer } from 'lucide-react';

const PetCareGuides = () => {
  const companyName = import.meta.env.VITE_COMPANY_NAME || 'Dog Store';
  const dogGuides = [
    {
      title: 'How to Measure Your Dog for Apparel',
      icon: Scissors,
      content: [
        'Use a soft measuring tape for accurate measurements',
        'Measure neck at the base where the collar sits',
        'Chest measurement: widest part behind front legs',
        'Back length: from neck base to tail base',
        'Keep your dog standing naturally while measuring',
        'Add 1-2 cm for comfort in fitted garments',
      ],
    },
    {
      title: 'Food Transition Guide',
      icon: Utensils,
      content: [
        'Never switch food abruptly - it can cause digestive upset',
        'Day 1-2: 75% old food, 25% new food',
        'Day 3-4: 50% old food, 50% new food',
        'Day 5-6: 25% old food, 75% new food',
        'Day 7+: 100% new food',
        'Monitor for any digestive issues during transition',
      ],
    },
    {
      title: 'Bathing Do\'s and Don\'ts',
      icon: Heart,
      content: [
        'DO: Brush before bathing to remove tangles',
        'DO: Use lukewarm water (not hot or cold)',
        'DO: Use pet-specific shampoo, not human products',
        'DON\'T: Get water in ears - use cotton balls',
        'DON\'T: Bathe too frequently (every 4-6 weeks is ideal)',
        'DO: Dry thoroughly, especially in cold weather',
      ],
    },
    {
      title: 'Seasonal Health Tips',
      icon: Thermometer,
      content: [
        'Summer: Avoid walks during peak heat (10 AM - 4 PM)',
        'Summer: Always carry water and watch for panting',
        'Winter: Use sweaters for short-haired breeds',
        'Winter: Check paws for ice balls and salt',
        'Monsoon: Dry paws after walks to prevent fungal infections',
        'Year-round: Maintain flea and tick prevention',
      ],
    },
  ];

  const catGuides = [
    {
      title: 'Understanding Cat Nutrition',
      icon: Utensils,
      content: [
        'Cats are obligate carnivores - protein is essential',
        'Wet food helps with hydration',
        'Avoid foods with fillers like corn and wheat',
        'Kittens need kitten-specific food until 1 year',
        'Senior cats (7+) benefit from joint-support formulas',
        'Always provide fresh water alongside dry food',
      ],
    },
    {
      title: 'Grooming Your Cat',
      icon: Scissors,
      content: [
        'Short-haired cats: brush 1-2 times per week',
        'Long-haired cats: brush daily to prevent mats',
        'Use cat-specific grooming tools',
        'Regular brushing reduces hairballs',
        'Trim nails every 2-3 weeks',
        'Clean ears monthly with vet-approved cleaner',
      ],
    },
    {
      title: 'Hairball Prevention',
      icon: Heart,
      content: [
        'Regular grooming removes loose fur',
        'Hairball control treats can help',
        'Add fiber to diet (hairball control food)',
        'Keep cat hydrated with wet food or fountains',
        'Hairball gel/paste aids digestion',
        'See vet if vomiting is frequent or unproductive',
      ],
    },
    {
      title: 'Stress Reduction Tips',
      icon: Thermometer,
      content: [
        'Maintain consistent routines',
        'Provide vertical spaces (cat trees, shelves)',
        'Multiple litter boxes (1 per cat + 1 extra)',
        'Calming diffusers can reduce anxiety',
        'Gradual introductions to new pets/people',
        'Safe hiding spots in each room',
      ],
    },
  ];

  const GuideCard = ({ guide }: { guide: typeof dogGuides[0] }) => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <guide.icon className="h-5 w-5 text-primary" />
          {guide.title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="space-y-2">
          {guide.content.map((item, idx) => (
            <li key={idx} className="text-muted-foreground text-sm flex items-start gap-2">
              <span className="text-primary mt-1">•</span>
              {item}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );

  return (
    <div className="min-h-screen font-inter">
      <Header />
      <main className="container mx-auto py-8 px-4">
        <h1 className="text-3xl font-bold mb-2">Pet Care Guides</h1>
        <p className="text-muted-foreground mb-8">Expert tips to keep your furry friends happy and healthy</p>

        <Tabs defaultValue="dogs" className="space-y-6">
          <TabsList>
            <TabsTrigger value="dogs" className="flex items-center gap-2">
              <Dog className="h-4 w-4" /> Dog Care
            </TabsTrigger>
            <TabsTrigger value="cats" className="flex items-center gap-2">
              <Cat className="h-4 w-4" /> Cat Care
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dogs">
            <div className="grid md:grid-cols-2 gap-6">
              {dogGuides.map((guide) => (
                <GuideCard key={guide.title} guide={guide} />
              ))}
            </div>
          </TabsContent>

          <TabsContent value="cats">
            <div className="grid md:grid-cols-2 gap-6">
              {catGuides.map((guide) => (
                <GuideCard key={guide.title} guide={guide} />
              ))}
            </div>
          </TabsContent>
        </Tabs>

        <Card className="mt-8">
          <CardHeader>
            <CardTitle>Need Personalized Advice?</CardTitle>
            <CardDescription>Our pet care experts are here to help</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground mb-4">
              While these guides cover general pet care, every pet is unique. For specific health concerns 
              or behavioral issues, we recommend consulting with a veterinarian.
            </p>
            <p className="text-sm">
              Have product questions? Contact us at{' '}
              <a href={`mailto:support@${companyName.toLowerCase()}.com`} className="text-primary hover:underline">
                support@{companyName.toLowerCase()}.com
              </a>
            </p>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
};

export default PetCareGuides;
