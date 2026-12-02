import { ResourcePage } from "@/components/admin/resource-page";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function Page() {
  return (
    <Tabs defaultValue="technologies">
      <TabsList className="mb-4">
        <TabsTrigger value="technologies">Technologies</TabsTrigger>
        <TabsTrigger value="categories">Categories</TabsTrigger>
      </TabsList>
      <TabsContent value="technologies"><ResourcePage name="technologies" /></TabsContent>
      <TabsContent value="categories"><ResourcePage name="skill-categories" /></TabsContent>
    </Tabs>
  );
}
