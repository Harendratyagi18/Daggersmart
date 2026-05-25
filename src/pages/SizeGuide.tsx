import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Ruler, Dog, Cat } from 'lucide-react';

const SizeGuide = () => {
  const dogSizes = [
    { size: 'XS', weight: '1-3 kg', chest: '28-35 cm', neck: '18-22 cm', back: '20-25 cm', breeds: 'Chihuahua, Pomeranian, Toy Poodle' },
    { size: 'S', weight: '3-6 kg', chest: '35-42 cm', neck: '22-28 cm', back: '25-30 cm', breeds: 'Shih Tzu, Maltese, Yorkshire Terrier' },
    { size: 'M', weight: '6-12 kg', chest: '42-52 cm', neck: '28-35 cm', back: '30-40 cm', breeds: 'Beagle, Cocker Spaniel, French Bulldog' },
    { size: 'L', weight: '12-25 kg', chest: '52-65 cm', neck: '35-45 cm', back: '40-50 cm', breeds: 'Labrador, Golden Retriever, Boxer' },
    { size: 'XL', weight: '25-40 kg', chest: '65-80 cm', neck: '45-55 cm', back: '50-60 cm', breeds: 'German Shepherd, Rottweiler, Doberman' },
    { size: 'XXL', weight: '40+ kg', chest: '80-95 cm', neck: '55-65 cm', back: '60-70 cm', breeds: 'Great Dane, Saint Bernard, Mastiff' },
  ];

  const catSizes = [
    { size: 'S', weight: '2-4 kg', chest: '30-36 cm', neck: '20-24 cm', breeds: 'Siamese, Abyssinian, Singapura' },
    { size: 'M', weight: '4-6 kg', chest: '36-42 cm', neck: '24-28 cm', breeds: 'Persian, British Shorthair, Bengal' },
    { size: 'L', weight: '6-8 kg', chest: '42-48 cm', neck: '28-32 cm', breeds: 'Maine Coon, Ragdoll, Norwegian Forest' },
  ];

  return (
    <div className="min-h-screen font-inter">
      <Header />
      <main className="container mx-auto py-8 px-4">
        <h1 className="text-3xl font-bold mb-8">Size Guide</h1>

        {/* How to Measure */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Ruler className="h-5 w-5 text-primary" />
              How to Measure Your Pet
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-6">
              <div>
                <h4 className="font-semibold mb-2">1. Neck</h4>
                <p className="text-muted-foreground text-sm">
                  Measure around the base of the neck where the collar sits. 
                  You should be able to fit two fingers between the tape and neck.
                </p>
              </div>
              <div>
                <h4 className="font-semibold mb-2">2. Chest/Girth</h4>
                <p className="text-muted-foreground text-sm">
                  Measure the widest part of the chest, usually just behind the front legs. 
                  Keep tape snug but not tight.
                </p>
              </div>
              <div>
                <h4 className="font-semibold mb-2">3. Back Length</h4>
                <p className="text-muted-foreground text-sm">
                  Measure from the base of the neck (where collar sits) to the base of the tail.
                </p>
              </div>
            </div>
            <div className="mt-4 p-4 bg-muted rounded-lg">
              <p className="text-sm"><strong>Pro Tip:</strong> If your pet is between sizes, choose the larger size for comfort. For fitted items like raincoats, go with the smaller size.</p>
            </div>
          </CardContent>
        </Card>

        {/* Size Charts */}
        <Tabs defaultValue="dogs" className="space-y-6">
          <TabsList>
            <TabsTrigger value="dogs" className="flex items-center gap-2">
              <Dog className="h-4 w-4" /> Dogs
            </TabsTrigger>
            <TabsTrigger value="cats" className="flex items-center gap-2">
              <Cat className="h-4 w-4" /> Cats
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dogs">
            <Card>
              <CardHeader>
                <CardTitle>Dog Size Chart</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Size</TableHead>
                        <TableHead>Weight</TableHead>
                        <TableHead>Chest</TableHead>
                        <TableHead>Neck</TableHead>
                        <TableHead>Back Length</TableHead>
                        <TableHead>Common Breeds</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {dogSizes.map((row) => (
                        <TableRow key={row.size}>
                          <TableCell className="font-semibold">{row.size}</TableCell>
                          <TableCell>{row.weight}</TableCell>
                          <TableCell>{row.chest}</TableCell>
                          <TableCell>{row.neck}</TableCell>
                          <TableCell>{row.back}</TableCell>
                          <TableCell className="text-muted-foreground text-sm">{row.breeds}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="cats">
            <Card>
              <CardHeader>
                <CardTitle>Cat Size Chart</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Size</TableHead>
                        <TableHead>Weight</TableHead>
                        <TableHead>Chest</TableHead>
                        <TableHead>Neck</TableHead>
                        <TableHead>Common Breeds</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {catSizes.map((row) => (
                        <TableRow key={row.size}>
                          <TableCell className="font-semibold">{row.size}</TableCell>
                          <TableCell>{row.weight}</TableCell>
                          <TableCell>{row.chest}</TableCell>
                          <TableCell>{row.neck}</TableCell>
                          <TableCell className="text-muted-foreground text-sm">{row.breeds}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Additional Tips */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle>Fitting Tips</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-muted-foreground">
              <li>• <strong>Puppies:</strong> Consider sizing up as they grow quickly</li>
              <li>• <strong>Deep-chested breeds</strong> (Greyhounds, Whippets): May need a larger chest size</li>
              <li>• <strong>Barrel-chested breeds</strong> (Bulldogs, Pugs): Focus on chest measurement</li>
              <li>• <strong>Long-bodied breeds</strong> (Dachshunds, Corgis): Back length is most important</li>
              <li>• <strong>Still unsure?</strong> Contact our support team with your pet's measurements!</li>
            </ul>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
};

export default SizeGuide;
