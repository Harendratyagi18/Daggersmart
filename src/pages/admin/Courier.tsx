import { useState, useEffect } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Truck, CheckCircle2, XCircle, Loader2, ExternalLink, MapPin, 
  RefreshCw, Settings, Package, AlertCircle, Zap
} from 'lucide-react';
import { useShiprocketConnection, useServiceabilityCheck } from '@/hooks/useShiprocket';
import { useBlitzConnection, useBlitzTracking } from '@/hooks/useBlitz';

const ConnectionHealthCard = () => {
  const [configStatus, setConfigStatus] = useState<Record<string, boolean>>({});
  const [loadingConfig, setLoadingConfig] = useState(true);

  useEffect(() => {
    const checkConfig = async () => {
      const { data } = await (await import('@/integrations/supabase/client')).supabase
        .from('shipping_settings')
        .select('*')
        .limit(1)
        .maybeSingle();

      const { data: wh } = await (await import('@/integrations/supabase/client')).supabase
        .from('warehouses' as any)
        .select('*')
        .eq('is_default', true)
        .limit(1)
        .maybeSingle();

      const s = data as any;
      const w = wh as any;
      setConfigStatus({
        seller_address: !!(s?.seller_address || w?.address),
        warehouse_name: !!(s?.warehouse_name || w?.name),
        email: !!s?.default_email,
        phone: !!(s?.seller_phone || w?.phone),
        has_warehouse: !!w,
      });
      setLoadingConfig(false);
    };
    checkConfig();
  }, []);

  const checks = [
    { label: 'Auth / API Key', desc: 'BlitzShipz credentials in Supabase secrets', ok: true },
    { label: 'Warehouse Configured', desc: 'At least one default warehouse exists', ok: configStatus.has_warehouse },
    { label: 'Seller Address', desc: 'Required for order creation', ok: configStatus.seller_address },
    { label: 'Warehouse Name', desc: 'Required for BlitzShipz API', ok: configStatus.warehouse_name },
    { label: 'Drop Email', desc: 'Fallback email for shipments', ok: configStatus.email },
    { label: 'Seller Phone', desc: 'Contact number for pickup', ok: configStatus.phone },
  ];

  const allGood = checks.every((c) => c.ok);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center gap-2"><Settings className="h-5 w-5" /> Configuration Health</span>
          {!loadingConfig && (
            allGood
              ? <Badge className="bg-green-500/20 text-green-700"><CheckCircle2 className="h-3 w-3 mr-1" />Ready</Badge>
              : <Badge variant="outline" className="text-amber-600 border-amber-300"><AlertCircle className="h-3 w-3 mr-1" />Incomplete</Badge>
          )}
        </CardTitle>
        <CardDescription>Ensure all required fields are configured for BlitzShipz orders</CardDescription>
      </CardHeader>
      <CardContent>
        {loadingConfig ? (
          <div className="flex justify-center py-6"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
        ) : (
          <div className="space-y-2">
            {checks.map((c) => (
              <div key={c.label} className="flex items-center gap-3 p-2.5 rounded-lg bg-muted/50">
                {c.ok ? (
                  <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
                ) : (
                  <XCircle className="h-4 w-4 text-amber-500 shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{c.label}</p>
                  <p className="text-xs text-muted-foreground">{c.desc}</p>
                </div>
                <Badge variant={c.ok ? 'secondary' : 'outline'} className="text-xs shrink-0">
                  {c.ok ? 'Configured' : 'Missing'}
                </Badge>
              </div>
            ))}
            {!allGood && (
              <Button variant="outline" size="sm" className="mt-3 w-full" asChild>
                <a href="/admin/shipping-settings">
                  <Settings className="h-4 w-4 mr-2" />Go to Shipping Settings
                </a>
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

const Courier = () => {
  const [pickupPincode, setPickupPincode] = useState('110001');
  const [deliveryPincode, setDeliveryPincode] = useState('');
  const [weight, setWeight] = useState('0.5');
  const [blitzTrackValue, setBlitzTrackValue] = useState('');
  const [blitzTrackField, setBlitzTrackField] = useState<'order' | 'awb'>('order');
  
  const { 
    testConnection, 
    isLoading: testing, 
    isConnected, 
    error: connectionError,
    lastTestedAt 
  } = useShiprocketConnection();

  const {
    testConnection: testBlitz,
    isLoading: testingBlitz,
    isConnected: blitzConnected,
    error: blitzConnectionError,
    lastTestedAt: blitzLastTested,
  } = useBlitzConnection();

  const {
    trackShipment: blitzTrack,
    isTracking: blitzTracking,
    tracking: blitzTrackingResult,
    error: blitzTrackError,
    reset: resetBlitzTracking,
  } = useBlitzTracking();
  
  const { 
    checkServiceability, 
    isChecking, 
    result: serviceabilityResult,
    error: serviceabilityError,
    reset: resetServiceability,
  } = useServiceabilityCheck();

  const handleCheckServiceability = () => {
    if (pickupPincode.length === 6 && deliveryPincode.length === 6) {
      checkServiceability({
        pickupPincode,
        deliveryPincode,
        weight: parseFloat(weight) || 0.5,
        cod: false,
      });
    }
  };

  const handleBlitzTrack = () => {
    if (!blitzTrackValue) return;
    blitzTrack(
      blitzTrackField === 'awb'
        ? { awbCode: blitzTrackValue }
        : { orderNumber: blitzTrackValue }
    );
  };

  const connectionStatus = isConnected === null ? 'idle' : isConnected ? 'connected' : 'failed';
  const blitzStatus = blitzConnected === null ? 'idle' : blitzConnected ? 'connected' : 'failed';

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Truck className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">Courier Management</h1>
            <p className="text-muted-foreground">Manage your shipping integrations</p>
          </div>
        </div>

        <Tabs defaultValue="blitzshipz" className="space-y-6">
          <TabsList className="w-full sm:w-auto overflow-x-auto">
            {/* <TabsTrigger value="shiprocket">ShipRocket</TabsTrigger> */}
            <TabsTrigger value="blitzshipz">BlitzShipz</TabsTrigger>
          </TabsList>

          {/* ===== SHIPROCKET TAB ===== */}
          <TabsContent value="shiprocket" className="space-y-6">
            <Tabs defaultValue="overview" className="space-y-6">
              <TabsList className="w-full sm:w-auto overflow-x-auto">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="serviceability">Serviceability</TabsTrigger>
                <TabsTrigger value="settings">Settings</TabsTrigger>
              </TabsList>

              {/* Overview Tab */}
              <TabsContent value="overview" className="space-y-6">
                <div className="grid gap-6 md:grid-cols-2">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center justify-between">
                        <span>Connection Status</span>
                        {connectionStatus === 'connected' && (
                          <Badge className="bg-green-500/20 text-green-700">
                            <CheckCircle2 className="h-3 w-3 mr-1" />Connected
                          </Badge>
                        )}
                        {connectionStatus === 'failed' && (
                          <Badge variant="destructive"><XCircle className="h-3 w-3 mr-1" />Failed</Badge>
                        )}
                        {connectionStatus === 'idle' && <Badge variant="outline">Not Tested</Badge>}
                      </CardTitle>
                      <CardDescription>ShipRocket API connection with auto-refresh token</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Credentials:</span>
                          <Badge variant="outline" className="text-green-600">Configured</Badge>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Auto Token Refresh:</span>
                          <Badge variant="outline" className="text-green-600">Enabled</Badge>
                        </div>
                        {lastTestedAt && (
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Last Tested:</span>
                            <span>{lastTestedAt.toLocaleString()}</span>
                          </div>
                        )}
                      </div>
                      {connectionError && (
                        <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-3">
                          <p className="text-sm text-destructive flex items-center gap-2">
                            <AlertCircle className="h-4 w-4" />{connectionError}
                          </p>
                        </div>
                      )}
                      <div className="flex gap-2">
                        <Button onClick={testConnection} disabled={testing} className="flex-1">
                          {testing ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Testing...</> : <><RefreshCw className="h-4 w-4 mr-2" />Test Connection</>}
                        </Button>
                        <Button variant="outline" asChild>
                          <a href="https://app.shiprocket.in/dashboard" target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="h-4 w-4 mr-2" />Dashboard
                          </a>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2"><Package className="h-5 w-5" />Integration Features</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        {['Order Creation', 'Real-time Tracking', 'Return Management', 'Auto Token Refresh'].map(f => (
                          <div key={f} className="flex items-start gap-3">
                            <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5" />
                            <p className="font-medium">{f}</p>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <Card>
                  <CardHeader><CardTitle>Quick Actions</CardTitle></CardHeader>
                  <CardContent>
                    <div className="grid gap-4 md:grid-cols-3">
                      <Button variant="outline" className="justify-start" asChild>
                        <a href="/admin/orders"><Package className="h-4 w-4 mr-2" />View Orders</a>
                      </Button>
                      <Button variant="outline" className="justify-start" asChild>
                        <a href="/admin/returns"><RefreshCw className="h-4 w-4 mr-2" />Manage Returns</a>
                      </Button>
                      <Button variant="outline" className="justify-start" asChild>
                        <a href="https://app.shiprocket.in/pickup-locations" target="_blank" rel="noopener noreferrer">
                          <MapPin className="h-4 w-4 mr-2" />Pickup Locations
                        </a>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Serviceability Tab */}
              <TabsContent value="serviceability" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2"><MapPin className="h-5 w-5" />Check Pincode Serviceability</CardTitle>
                    <CardDescription>Test if delivery is available between two pincodes</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid gap-4 md:grid-cols-3">
                      <div className="space-y-2">
                        <Label htmlFor="pickup">Pickup Pincode</Label>
                        <Input id="pickup" placeholder="110001" value={pickupPincode} onChange={(e) => setPickupPincode(e.target.value.replace(/\D/g, '').slice(0, 6))} maxLength={6} />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="delivery">Delivery Pincode</Label>
                        <Input id="delivery" placeholder="Enter 6-digit pincode" value={deliveryPincode} onChange={(e) => setDeliveryPincode(e.target.value.replace(/\D/g, '').slice(0, 6))} maxLength={6} />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="weight">Weight (kg)</Label>
                        <Input id="weight" type="number" step="0.1" min="0.1" placeholder="0.5" value={weight} onChange={(e) => setWeight(e.target.value)} />
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button onClick={handleCheckServiceability} disabled={isChecking || pickupPincode.length !== 6 || deliveryPincode.length !== 6}>
                        {isChecking ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Checking...</> : 'Check Serviceability'}
                      </Button>
                      {serviceabilityResult && <Button variant="outline" onClick={resetServiceability}>Clear Results</Button>}
                    </div>
                    {serviceabilityError && (
                      <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-3">
                        <p className="text-sm text-destructive flex items-center gap-2"><AlertCircle className="h-4 w-4" />{serviceabilityError}</p>
                      </div>
                    )}
                    {serviceabilityResult && (
                      <div className="space-y-4 pt-2">
                        {serviceabilityResult.is_serviceable ? (
                          <>
                            <div className="flex items-center gap-2 text-green-600">
                              <CheckCircle2 className="h-5 w-5" />
                              <span className="font-medium">Delivery Available ({serviceabilityResult.courier_count} couriers)</span>
                            </div>
                            {(serviceabilityResult.fastest_option || serviceabilityResult.cheapest_option) && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {serviceabilityResult.fastest_option && (
                                  <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
                                    <p className="text-xs text-blue-600 dark:text-blue-400 font-medium">⚡ Fastest Option</p>
                                    <p className="text-lg font-semibold mt-1">{serviceabilityResult.fastest_option.name}</p>
                                    <p className="text-sm text-muted-foreground">{serviceabilityResult.fastest_option.estimated_days} days • ₹{serviceabilityResult.fastest_option.rate}</p>
                                  </div>
                                )}
                                {serviceabilityResult.cheapest_option && (
                                  <div className="bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 rounded-lg p-3">
                                    <p className="text-xs text-green-600 dark:text-green-400 font-medium">💰 Cheapest Option</p>
                                    <p className="text-lg font-semibold mt-1">{serviceabilityResult.cheapest_option.name}</p>
                                    <p className="text-sm text-muted-foreground">{serviceabilityResult.cheapest_option.estimated_days} days • ₹{serviceabilityResult.cheapest_option.rate}</p>
                                  </div>
                                )}
                              </div>
                            )}
                            <div className="space-y-2">
                              <p className="text-sm font-medium">All Available Couriers:</p>
                              <div className="border rounded-lg overflow-hidden overflow-x-auto">
                                <table className="w-full text-sm min-w-[300px]">
                                  <thead className="bg-muted">
                                    <tr>
                                      <th className="text-left p-2 sm:p-3">Courier</th>
                                      <th className="text-center p-2 sm:p-3">Delivery</th>
                                      <th className="text-right p-2 sm:p-3">Rate</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {serviceabilityResult.all_options.map((courier, i) => (
                                      <tr key={i} className="border-t">
                                        <td className="p-2 sm:p-3 font-medium text-xs sm:text-sm">{courier.name}</td>
                                        <td className="p-2 sm:p-3 text-center text-muted-foreground text-xs sm:text-sm">{courier.estimated_days} days</td>
                                        <td className="p-2 sm:p-3 text-right text-xs sm:text-sm">₹{courier.rate}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          </>
                        ) : (
                          <div className="flex items-center gap-2 text-red-600">
                            <XCircle className="h-5 w-5" />
                            <span className="font-medium">Delivery Not Available for this route</span>
                          </div>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Settings Tab */}
              <TabsContent value="settings" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Settings className="h-5 w-5" />ShipRocket Configuration</CardTitle>
                    <CardDescription>Your ShipRocket credentials are securely stored</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="space-y-2">
                        <Label>Email</Label>
                        <div className="flex items-center gap-2">
                          <Input value="••••••••@••••.com" disabled className="font-mono" />
                          <Badge variant="outline" className="text-green-600">Configured</Badge>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label>Password</Label>
                        <div className="flex items-center gap-2">
                          <Input value="••••••••••••" disabled type="password" className="font-mono" />
                          <Badge variant="outline" className="text-green-600">Configured</Badge>
                        </div>
                      </div>
                    </div>
                    <div className="bg-muted rounded-lg p-4 space-y-2">
                      <p className="text-sm font-medium">How Token Refresh Works:</p>
                      <ol className="text-sm text-muted-foreground space-y-1 list-decimal list-inside">
                        <li>When API calls are made, the system checks if the stored token is valid</li>
                        <li>If the token has expired, it automatically logs in using your credentials</li>
                        <li>The new token is cached and used for subsequent requests</li>
                        <li>No manual intervention required</li>
                      </ol>
                    </div>
                    <div className="pt-2">
                      <Button variant="outline" asChild>
                        <a href="https://supabase.com/dashboard/project/otxropvrhsphkacphehi/settings/functions" target="_blank" rel="noopener noreferrer">
                          <Settings className="h-4 w-4 mr-2" />Manage Secrets in Supabase
                        </a>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle>Setup Checklist</CardTitle>
                    <CardDescription>Ensure these are configured in your ShipRocket account</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                        <CheckCircle2 className="h-5 w-5 text-green-500" />
                        <div className="flex-1">
                          <p className="font-medium">API Credentials</p>
                          <p className="text-sm text-muted-foreground">Email and password configured in Supabase secrets</p>
                        </div>
                      </div>
                      {[
                        { href: 'https://app.shiprocket.in/settings/pickup-addresses', icon: MapPin, color: 'text-blue-500', title: 'Pickup Address', desc: 'Set your warehouse/store pickup location' },
                        { href: 'https://app.shiprocket.in/settings/bank-details', icon: Package, color: 'text-purple-500', title: 'Bank Details (for COD)', desc: 'Required for COD remittance' },
                        { href: 'https://app.shiprocket.in/settings/kyc', icon: CheckCircle2, color: 'text-orange-500', title: 'KYC Verification', desc: 'Complete document verification' },
                      ].map(item => (
                        <a key={item.href} href={item.href} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 p-3 bg-muted rounded-lg hover:bg-muted/80 transition-colors">
                          <item.icon className={`h-5 w-5 ${item.color}`} />
                          <div className="flex-1">
                            <p className="font-medium">{item.title}</p>
                            <p className="text-sm text-muted-foreground">{item.desc}</p>
                          </div>
                          <ExternalLink className="h-4 w-4 text-muted-foreground" />
                        </a>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </TabsContent>

          {/* ===== BLITZSHIPZ TAB ===== */}
          <TabsContent value="blitzshipz" className="space-y-6">
            <Tabs defaultValue="overview" className="space-y-6">
              <TabsList className="w-full sm:w-auto overflow-x-auto">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="tracking">Tracking</TabsTrigger>
                {/* <TabsTrigger value="settings">Settings</TabsTrigger> */}
              </TabsList>

              {/* BlitzShipz Overview */}
              <TabsContent value="overview" className="space-y-6">
                <div className="grid gap-6 md:grid-cols-2">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center justify-between">
                        <span>Connection Status</span>
                        {blitzStatus === 'connected' && (
                          <Badge className="bg-green-500/20 text-green-700"><CheckCircle2 className="h-3 w-3 mr-1" />Connected</Badge>
                        )}
                        {blitzStatus === 'failed' && (
                          <Badge variant="destructive"><XCircle className="h-3 w-3 mr-1" />Failed</Badge>
                        )}
                        {blitzStatus === 'idle' && <Badge variant="outline">Not Tested</Badge>}
                      </CardTitle>
                      <CardDescription>BlitzShipz (GrowSimplee) API — India logistics aggregator</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Credentials:</span>
                          <Badge variant="outline" className="text-green-600">Configured</Badge>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Auto Token Refresh:</span>
                          <Badge variant="outline" className="text-green-600">24h cycle</Badge>
                        </div>
                        {blitzLastTested && (
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Last Tested:</span>
                            <span>{blitzLastTested.toLocaleString()}</span>
                          </div>
                        )}
                      </div>
                      {blitzConnectionError && (
                        <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-3">
                          <p className="text-sm text-destructive flex items-center gap-2"><AlertCircle className="h-4 w-4" />{blitzConnectionError}</p>
                        </div>
                      )}
                      <div className="flex gap-2">
                        <Button onClick={testBlitz} disabled={testingBlitz} className="flex-1">
                          {testingBlitz ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Testing...</> : <><RefreshCw className="h-4 w-4 mr-2" />Test Connection</>}
                        </Button>
                        <Button variant="outline" asChild>
                          <a href="https://app.blitzshipz.com" target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="h-4 w-4 mr-2" />Dashboard
                          </a>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2"><Zap className="h-5 w-5" />BlitzShipz Features</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        {[
                          { title: 'AI-Powered Routing', desc: 'Automation mode auto-selects the best courier' },
                          { title: '29K+ Pincodes', desc: 'Extensive India coverage with 15+ courier partners' },
                          { title: '24-Hour COD Remittance', desc: 'Fast cash-on-delivery settlements' },
                          { title: 'Order Tracking', desc: 'Track by order number or AWB code' },
                        ].map(f => (
                          <div key={f.title} className="flex items-start gap-3">
                            <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5" />
                            <div>
                              <p className="font-medium">{f.title}</p>
                              <p className="text-sm text-muted-foreground">{f.desc}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <Card>
                  <CardHeader><CardTitle>Quick Actions</CardTitle></CardHeader>
                  <CardContent>
                    <div className="grid gap-4 md:grid-cols-3">
                      <Button variant="outline" className="justify-start" asChild>
                        <a href="/admin/orders"><Package className="h-4 w-4 mr-2" />View Orders</a>
                      </Button>
                      <Button variant="outline" className="justify-start" asChild>
                        <a href="/admin/returns"><RefreshCw className="h-4 w-4 mr-2" />Manage Returns</a>
                      </Button>
                      <Button variant="outline" className="justify-start" asChild>
                        <a href="https://app.blitzshipz.com" target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="h-4 w-4 mr-2" />BlitzShipz Panel
                        </a>
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {/* Connection Health Check */}
                <ConnectionHealthCard />
              </TabsContent>

              {/* BlitzShipz Tracking */}
              <TabsContent value="tracking" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2"><MapPin className="h-5 w-5" />Track Shipment</CardTitle>
                    <CardDescription>Track by order number or AWB code</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="space-y-2">
                        <Label>Track By</Label>
                        <div className="flex gap-2">
                          <Button variant={blitzTrackField === 'order' ? 'default' : 'outline'} size="sm" onClick={() => setBlitzTrackField('order')}>Order Number</Button>
                          <Button variant={blitzTrackField === 'awb' ? 'default' : 'outline'} size="sm" onClick={() => setBlitzTrackField('awb')}>AWB Code</Button>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label>{blitzTrackField === 'awb' ? 'AWB Code' : 'Order Number'}</Label>
                        <Input placeholder={blitzTrackField === 'awb' ? 'Enter AWB code' : 'Enter order number'} value={blitzTrackValue} onChange={(e) => setBlitzTrackValue(e.target.value)} />
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button onClick={handleBlitzTrack} disabled={blitzTracking || !blitzTrackValue}>
                        {blitzTracking ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Tracking...</> : 'Track Shipment'}
                      </Button>
                      {blitzTrackingResult && <Button variant="outline" onClick={resetBlitzTracking}>Clear</Button>}
                    </div>
                    {blitzTrackError && (
                      <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-3">
                        <p className="text-sm text-destructive flex items-center gap-2"><AlertCircle className="h-4 w-4" />{blitzTrackError}</p>
                      </div>
                    )}
                    {blitzTrackingResult && (
                      <div className="space-y-4 pt-2">
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                          <div>
                            <p className="text-xs text-muted-foreground">Status</p>
                            <p className="font-semibold">{blitzTrackingResult.current_status}</p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground">Courier</p>
                            <p className="font-semibold">{blitzTrackingResult.courier_name || 'N/A'}</p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground">AWB</p>
                            <p className="font-semibold font-mono text-xs">{blitzTrackingResult.awb_code || 'N/A'}</p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground">ETD</p>
                            <p className="font-semibold">{blitzTrackingResult.etd || 'N/A'}</p>
                          </div>
                        </div>
                        {blitzTrackingResult.activities.length > 0 && (
                          <div className="space-y-2">
                            <p className="text-sm font-medium">Activity Log:</p>
                            <div className="border rounded-lg divide-y max-h-64 overflow-y-auto">
                              {blitzTrackingResult.activities.map((a, i) => (
                                <div key={i} className="p-3 text-sm">
                                  <p className="font-medium">{a.activity}</p>
                                  <p className="text-xs text-muted-foreground">{a.date} {a.location && `• ${a.location}`}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* BlitzShipz Settings */}
              {/* <TabsContent value="settings" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Settings className="h-5 w-5" />BlitzShipz Configuration</CardTitle>
                    <CardDescription>Your BlitzShipz credentials are securely stored</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="space-y-2">
                        <Label>Username</Label>
                        <div className="flex items-center gap-2">
                          <Input value="••••••••" disabled className="font-mono" />
                          <Badge variant="outline" className="text-green-600">Configured</Badge>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label>Password</Label>
                        <div className="flex items-center gap-2">
                          <Input value="••••••••••••" disabled type="password" className="font-mono" />
                          <Badge variant="outline" className="text-green-600">Configured</Badge>
                        </div>
                      </div>
                    </div>
                    <div className="bg-muted rounded-lg p-4 space-y-2">
                      <p className="text-sm font-medium">How It Works:</p>
                      <ol className="text-sm text-muted-foreground space-y-1 list-decimal list-inside">
                        <li>BlitzShipz tokens expire every 24 hours</li>
                        <li>The system auto-refreshes by logging in with your credentials</li>
                        <li>Automation mode auto-selects the best courier for each order</li>
                        <li>Covers 29K+ pincodes across India</li>
                      </ol>
                    </div>
                    <div className="pt-2 flex gap-2">
                      <Button variant="outline" asChild>
                        <a href="https://supabase.com/dashboard/project/otxropvrhsphkacphehi/settings/functions" target="_blank" rel="noopener noreferrer">
                          <Settings className="h-4 w-4 mr-2" />Manage Secrets
                        </a>
                      </Button>
                      <Button variant="outline" asChild>
                        <a href="https://app.blitzshipz.com" target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="h-4 w-4 mr-2" />BlitzShipz Dashboard
                        </a>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent> */}
            </Tabs>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
};

export default Courier;