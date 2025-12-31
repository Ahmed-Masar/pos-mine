import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { developmentOffers } from "@/data/developmentOffers";

const Index = () => {
  // رقم واتساب ثابت
  const whatsappNumber = "9647759603063";
  
  // Handle offer click - redirect to WhatsApp
  const handleOfferClick = (offer: typeof developmentOffers[0]) => {
    const message = encodeURIComponent(`مرحباً، أرغب بطلب عرض: ${offer.title}\n\nالسعر الكامل: ${offer.fullPrice?.toLocaleString()} د.ع\nالتقسيط: ${offer.installmentAmount?.toLocaleString()} × ${offer.installmentMonths} أشهر`);
    const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${message}`;
    window.open(whatsappUrl, '_blank');
  };
  return (
    <div className="min-h-screen bg-background py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header Section */}
        <div className="text-center mb-12">
          <h1 className="text-4xl sm:text-5xl font-bold mb-4 bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
            عروض التطوير من الشركة المطوّرة
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            طور نظامك بإضافات ذكية ومميزات متقدمة — بأسعار ميسّرة وبأقساط شهرية مريحة.
          </p>
        </div>

        {/* Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {developmentOffers.map((offer) => (
            <Card
              key={offer.id}
              className="group hover:shadow-lg transition-all duration-300 hover:border-primary/50 flex flex-col"
            >
              <CardHeader>
                <CardTitle className="text-2xl mb-2">{offer.title}</CardTitle>
                <CardDescription className="text-base leading-relaxed">
                  {offer.description}
                </CardDescription>
              </CardHeader>
              
              <CardContent className="flex-grow space-y-4">
                {offer.fullPrice && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">السعر الكامل:</p>
                    <p className="text-2xl font-bold text-primary">{offer.fullPrice.toLocaleString()} د.ع</p>
                  </div>
                )}
                
                {offer.installmentAmount && offer.installmentMonths && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">التقسيط:</p>
                    <p className="text-lg font-semibold">{offer.installmentAmount.toLocaleString()} × {offer.installmentMonths} أشهر</p>
                  </div>
                )}
              </CardContent>

              <CardFooter className="pt-4 border-t">
                <Button className="w-full" size="lg" onClick={() => handleOfferClick(offer)}>
                  اطلب الآن
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Index;
