import unittest
from gaez_module_ii import thermal_factor,limiting_thermal_factor,water_factor_total
class ModuleIITests(unittest.TestCase):
    def test_official_sugarcane_examples(self):
        self.assertAlmostEqual(thermal_factor(6250,5700,6000,6750),.8333333333)
        self.assertAlmostEqual(thermal_factor(5800,5700,6000,6750),.25)
    def test_thresholds(self):
        self.assertEqual(thermal_factor(5700,5700,6000,6750),0)
        self.assertEqual(thermal_factor(6000,5700,6000,6750),.75)
        self.assertEqual(thermal_factor(6750,5700,6000,6750),1)
        self.assertAlmostEqual(thermal_factor(15,30,20,10),.875)
    def test_limiting_factor(self):
        self.assertEqual(limiting_thermal_factor([.8,.4,1]),.4)
    def test_water(self):
        self.assertAlmostEqual(water_factor_total([4,4],[5,5],1),.8)
        self.assertEqual(water_factor_total([5],[5],1),1)
        with self.assertRaises(ValueError): water_factor_total([6],[5],1)
if __name__=="__main__": unittest.main()
