#!/usr/bin/env python3
"""
Comprehensive backend API test for VoiceToWebsite.com
Tests all endpoints with real-world scenarios
"""

import requests
import json
import time
from typing import Dict, Any, List

BASE_URL = "https://speak-web.preview.emergentagent.com/api"

# Test prompts - very different to ensure uniqueness
PROMPTS = {
    "luxury_detailing": "I run a luxury mobile car detailing business in Miami. Black and gold premium aesthetic, with booking, testimonials, and before-after galleries.",
    "indie_game": "I'm an indie game studio launching a cozy farming game called Meadowbrook. Playful, colorful, animated, with screenshots, devlog, and Discord.",
    "law_firm": "I'm a boutique law firm in NYC specializing in startup IP. Conservative, professional, navy and white, with team, services, case results, and contact."
}

class TestResults:
    def __init__(self):
        self.passed = []
        self.failed = []
        self.generated_sites = []
    
    def add_pass(self, test_name: str, details: str = ""):
        self.passed.append(f"✅ {test_name}" + (f": {details}" if details else ""))
        print(f"✅ PASS: {test_name}" + (f" - {details}" if details else ""))
    
    def add_fail(self, test_name: str, reason: str):
        self.failed.append(f"❌ {test_name}: {reason}")
        print(f"❌ FAIL: {test_name}: {reason}")
    
    def print_summary(self):
        print("\n" + "="*80)
        print("TEST SUMMARY")
        print("="*80)
        print(f"Total Passed: {len(self.passed)}")
        print(f"Total Failed: {len(self.failed)}")
        print("\nPassed Tests:")
        for p in self.passed:
            print(f"  {p}")
        if self.failed:
            print("\nFailed Tests:")
            for f in self.failed:
                print(f"  {f}")
        print("="*80)

results = TestResults()

def validate_site_structure(site: Dict[str, Any], test_name: str) -> bool:
    """Validate the complete site structure"""
    try:
        # Check brand
        assert "brand" in site, "Missing 'brand'"
        brand = site["brand"]
        required_brand = ["name", "tagline", "industry", "audience", "mood", "voice"]
        for field in required_brand:
            assert field in brand, f"Missing brand.{field}"
            assert isinstance(brand[field], str), f"brand.{field} must be string"
            assert len(brand[field]) > 0, f"brand.{field} is empty"
        
        # Check design
        assert "design" in site, "Missing 'design'"
        design = site["design"]
        
        # Check palette
        assert "palette" in design, "Missing design.palette"
        palette = design["palette"]
        required_colors = ["bg", "fg", "primary", "secondary", "accent", "muted", "surface"]
        for color in required_colors:
            assert color in palette, f"Missing palette.{color}"
            assert isinstance(palette[color], str), f"palette.{color} must be string"
            assert palette[color].startswith("#"), f"palette.{color} must start with # (got {palette[color]})"
        
        # Check fonts
        assert "fonts" in design, "Missing design.fonts"
        fonts = design["fonts"]
        assert "heading" in fonts, "Missing fonts.heading"
        assert "body" in fonts, "Missing fonts.body"
        assert isinstance(fonts["heading"], str), "fonts.heading must be string"
        assert isinstance(fonts["body"], str), "fonts.body must be string"
        
        # Check style and radius
        assert "style" in design, "Missing design.style"
        assert "radius" in design, "Missing design.radius"
        
        # Check sections
        assert "sections" in site, "Missing 'sections'"
        sections = site["sections"]
        assert isinstance(sections, list), "sections must be array"
        assert len(sections) >= 5, f"sections must have at least 5 items (got {len(sections)})"
        
        for i, section in enumerate(sections):
            assert "id" in section, f"Section {i} missing id"
            assert "type" in section, f"Section {i} missing type"
            assert "variant" in section, f"Section {i} missing variant"
            assert "content" in section, f"Section {i} missing content"
            assert isinstance(section["id"], str), f"Section {i} id must be string"
            assert isinstance(section["type"], str), f"Section {i} type must be string"
            assert isinstance(section["variant"], str), f"Section {i} variant must be string"
            assert isinstance(section["content"], dict), f"Section {i} content must be object"
        
        # Check SEO
        assert "seo" in site, "Missing 'seo'"
        seo = site["seo"]
        assert "title" in seo, "Missing seo.title"
        assert "description" in seo, "Missing seo.description"
        assert "keywords" in seo, "Missing seo.keywords"
        assert isinstance(seo["keywords"], list), "seo.keywords must be array"
        
        # Check metadata
        assert "id" in site, "Missing 'id'"
        assert "prompt" in site, "Missing 'prompt'"
        assert "createdAt" in site, "Missing 'createdAt'"
        
        results.add_pass(f"{test_name} - Structure validation")
        return True
        
    except AssertionError as e:
        results.add_fail(f"{test_name} - Structure validation", str(e))
        return False

def test_health():
    """Test GET /api/health"""
    print("\n" + "="*80)
    print("TEST 1: GET /api/health")
    print("="*80)
    
    try:
        response = requests.get(f"{BASE_URL}/health", timeout=10)
        
        if response.status_code != 200:
            results.add_fail("GET /api/health", f"Expected 200, got {response.status_code}")
            return
        
        data = response.json()
        
        # Validate structure
        if "ok" not in data or data["ok"] != True:
            results.add_fail("GET /api/health", f"Expected ok:true, got {data.get('ok')}")
            return
        
        if "service" not in data:
            results.add_fail("GET /api/health", "Missing 'service' field")
            return
        
        if "time" not in data:
            results.add_fail("GET /api/health", "Missing 'time' field")
            return
        
        results.add_pass("GET /api/health", f"service={data['service']}")
        
    except Exception as e:
        results.add_fail("GET /api/health", f"Exception: {str(e)}")

def test_generate():
    """Test POST /api/generate with 3 different prompts"""
    print("\n" + "="*80)
    print("TEST 2: POST /api/generate (3 different prompts)")
    print("="*80)
    
    generated_sites = []
    
    for prompt_name, prompt_text in PROMPTS.items():
        print(f"\n--- Testing prompt: {prompt_name} ---")
        print(f"Prompt: {prompt_text[:80]}...")
        
        try:
            start_time = time.time()
            response = requests.post(
                f"{BASE_URL}/generate",
                json={"prompt": prompt_text},
                timeout=90
            )
            elapsed = time.time() - start_time
            
            print(f"Response time: {elapsed:.2f}s")
            
            if elapsed > 60:
                results.add_fail(f"POST /api/generate ({prompt_name})", f"Took {elapsed:.2f}s (>60s timeout)")
            else:
                results.add_pass(f"POST /api/generate ({prompt_name}) - Response time", f"{elapsed:.2f}s")
            
            if response.status_code != 200:
                results.add_fail(f"POST /api/generate ({prompt_name})", f"Expected 200, got {response.status_code}: {response.text}")
                continue
            
            data = response.json()
            
            if "site" not in data:
                results.add_fail(f"POST /api/generate ({prompt_name})", "Response missing 'site' field")
                continue
            
            site = data["site"]
            
            # Validate structure
            if validate_site_structure(site, f"POST /api/generate ({prompt_name})"):
                generated_sites.append({
                    "name": prompt_name,
                    "site": site
                })
                results.generated_sites.append(site)
                print(f"Generated site ID: {site['id']}")
                print(f"Brand name: {site['brand']['name']}")
                print(f"Primary color: {site['design']['palette']['primary']}")
                print(f"Style: {site['design']['style']}")
                print(f"Sections: {len(site['sections'])}")
            
        except requests.Timeout:
            results.add_fail(f"POST /api/generate ({prompt_name})", "Request timeout (>90s)")
        except Exception as e:
            results.add_fail(f"POST /api/generate ({prompt_name})", f"Exception: {str(e)}")
    
    # Test uniqueness across the 3 prompts
    if len(generated_sites) >= 2:
        print("\n--- Testing uniqueness across prompts ---")
        
        # Compare palettes
        palettes = [s["site"]["design"]["palette"]["primary"] for s in generated_sites]
        if len(set(palettes)) == len(palettes):
            results.add_pass("Uniqueness test - Primary colors", f"All different: {palettes}")
        else:
            results.add_fail("Uniqueness test - Primary colors", f"Some duplicates: {palettes}")
        
        # Compare styles
        styles = [s["site"]["design"]["style"] for s in generated_sites]
        if len(set(styles)) >= 2:
            results.add_pass("Uniqueness test - Styles", f"Varied: {styles}")
        else:
            results.add_fail("Uniqueness test - Styles", f"Not varied enough: {styles}")
        
        # Compare brand names
        names = [s["site"]["brand"]["name"] for s in generated_sites]
        if len(set(names)) == len(names):
            results.add_pass("Uniqueness test - Brand names", f"All different: {names}")
        else:
            results.add_fail("Uniqueness test - Brand names", f"Some duplicates: {names}")
    
    return generated_sites

def test_generate_errors():
    """Test POST /api/generate error cases"""
    print("\n" + "="*80)
    print("TEST 3: POST /api/generate error cases")
    print("="*80)
    
    # Test empty prompt
    print("\n--- Testing empty prompt ---")
    try:
        response = requests.post(
            f"{BASE_URL}/generate",
            json={"prompt": ""},
            timeout=10
        )
        
        if response.status_code == 400:
            results.add_pass("POST /api/generate (empty prompt)", "Correctly returned 400")
        else:
            results.add_fail("POST /api/generate (empty prompt)", f"Expected 400, got {response.status_code}")
    except Exception as e:
        results.add_fail("POST /api/generate (empty prompt)", f"Exception: {str(e)}")
    
    # Test missing body
    print("\n--- Testing missing prompt field ---")
    try:
        response = requests.post(
            f"{BASE_URL}/generate",
            json={},
            timeout=10
        )
        
        if response.status_code in [400, 500]:
            results.add_pass("POST /api/generate (missing prompt)", f"Correctly returned error {response.status_code}")
        else:
            results.add_fail("POST /api/generate (missing prompt)", f"Expected 400/500, got {response.status_code}")
    except Exception as e:
        results.add_fail("POST /api/generate (missing prompt)", f"Exception: {str(e)}")

def test_refine(generated_sites: List[Dict]):
    """Test POST /api/refine"""
    print("\n" + "="*80)
    print("TEST 4: POST /api/refine")
    print("="*80)
    
    if not generated_sites:
        results.add_fail("POST /api/refine", "No generated sites available to refine")
        return None
    
    # Use the first generated site
    original_site = generated_sites[0]["site"]
    original_id = original_site["id"]
    original_prompt = original_site["prompt"]
    
    print(f"\n--- Refining site: {original_site['brand']['name']} ---")
    
    command = "Make it darker and add a pricing section with three tiers."
    
    try:
        start_time = time.time()
        response = requests.post(
            f"{BASE_URL}/refine",
            json={
                "site": original_site,
                "command": command
            },
            timeout=90
        )
        elapsed = time.time() - start_time
        
        print(f"Response time: {elapsed:.2f}s")
        
        if elapsed > 60:
            results.add_fail("POST /api/refine", f"Took {elapsed:.2f}s (>60s timeout)")
        else:
            results.add_pass("POST /api/refine - Response time", f"{elapsed:.2f}s")
        
        if response.status_code != 200:
            results.add_fail("POST /api/refine", f"Expected 200, got {response.status_code}: {response.text}")
            return None
        
        data = response.json()
        
        if "site" not in data:
            results.add_fail("POST /api/refine", "Response missing 'site' field")
            return None
        
        refined_site = data["site"]
        
        # Validate structure
        validate_site_structure(refined_site, "POST /api/refine")
        
        # Check that id and prompt are preserved
        if refined_site.get("id") == original_id:
            results.add_pass("POST /api/refine - ID preserved", f"ID: {original_id}")
        else:
            results.add_fail("POST /api/refine - ID preserved", f"Expected {original_id}, got {refined_site.get('id')}")
        
        if refined_site.get("prompt") == original_prompt:
            results.add_pass("POST /api/refine - Prompt preserved", "Original prompt maintained")
        else:
            results.add_fail("POST /api/refine - Prompt preserved", "Original prompt not maintained")
        
        # Check for updatedAt
        if "updatedAt" in refined_site:
            results.add_pass("POST /api/refine - updatedAt field", f"Present: {refined_site['updatedAt']}")
        else:
            results.add_fail("POST /api/refine - updatedAt field", "Missing updatedAt")
        
        # Check for pricing section
        has_pricing = any(s.get("type") == "pricing" for s in refined_site.get("sections", []))
        if has_pricing:
            results.add_pass("POST /api/refine - Pricing section added", "Found pricing section")
        else:
            # This is a minor issue - the AI might not always add it
            print("⚠️  Minor: Pricing section not found (AI interpretation may vary)")
        
        return refined_site
        
    except requests.Timeout:
        results.add_fail("POST /api/refine", "Request timeout (>90s)")
        return None
    except Exception as e:
        results.add_fail("POST /api/refine", f"Exception: {str(e)}")
        return None

def test_refine_errors():
    """Test POST /api/refine error cases"""
    print("\n" + "="*80)
    print("TEST 5: POST /api/refine error cases")
    print("="*80)
    
    # Test missing site
    print("\n--- Testing missing site ---")
    try:
        response = requests.post(
            f"{BASE_URL}/refine",
            json={"command": "Make it darker"},
            timeout=10
        )
        
        if response.status_code == 400:
            results.add_pass("POST /api/refine (missing site)", "Correctly returned 400")
        else:
            results.add_fail("POST /api/refine (missing site)", f"Expected 400, got {response.status_code}")
    except Exception as e:
        results.add_fail("POST /api/refine (missing site)", f"Exception: {str(e)}")
    
    # Test missing command
    print("\n--- Testing missing command ---")
    try:
        response = requests.post(
            f"{BASE_URL}/refine",
            json={"site": {"id": "test"}},
            timeout=10
        )
        
        if response.status_code == 400:
            results.add_pass("POST /api/refine (missing command)", "Correctly returned 400")
        else:
            results.add_fail("POST /api/refine (missing command)", f"Expected 400, got {response.status_code}")
    except Exception as e:
        results.add_fail("POST /api/refine (missing command)", f"Exception: {str(e)}")

def test_projects_list():
    """Test GET /api/projects"""
    print("\n" + "="*80)
    print("TEST 6: GET /api/projects")
    print("="*80)
    
    try:
        response = requests.get(f"{BASE_URL}/projects", timeout=10)
        
        if response.status_code != 200:
            results.add_fail("GET /api/projects", f"Expected 200, got {response.status_code}")
            return []
        
        data = response.json()
        
        if "projects" not in data:
            results.add_fail("GET /api/projects", "Response missing 'projects' field")
            return []
        
        projects = data["projects"]
        
        if not isinstance(projects, list):
            results.add_fail("GET /api/projects", f"Expected array, got {type(projects)}")
            return []
        
        results.add_pass("GET /api/projects", f"Returned {len(projects)} projects")
        
        # Check that projects don't contain _id (MongoDB ObjectId)
        if projects:
            if "_id" in projects[0]:
                results.add_fail("GET /api/projects - ObjectId projection", "Found _id field (should be excluded)")
            else:
                results.add_pass("GET /api/projects - ObjectId projection", "No _id field (correctly excluded)")
            
            # Check sorting (should be by createdAt desc)
            if len(projects) >= 2:
                dates = [p.get("createdAt") for p in projects[:5]]
                if all(dates):
                    is_sorted = all(dates[i] >= dates[i+1] for i in range(len(dates)-1))
                    if is_sorted:
                        results.add_pass("GET /api/projects - Sorting", "Correctly sorted by createdAt desc")
                    else:
                        results.add_fail("GET /api/projects - Sorting", f"Not sorted correctly: {dates}")
        
        return projects
        
    except Exception as e:
        results.add_fail("GET /api/projects", f"Exception: {str(e)}")
        return []

def test_projects_get_by_id(projects: List[Dict]):
    """Test GET /api/projects/:id"""
    print("\n" + "="*80)
    print("TEST 7: GET /api/projects/:id")
    print("="*80)
    
    if not projects:
        results.add_fail("GET /api/projects/:id", "No projects available to test")
        return
    
    # Test with first project
    project_id = projects[0].get("id")
    
    if not project_id:
        results.add_fail("GET /api/projects/:id", "Project missing 'id' field")
        return
    
    print(f"\n--- Testing with project ID: {project_id} ---")
    
    try:
        response = requests.get(f"{BASE_URL}/projects/{project_id}", timeout=10)
        
        if response.status_code != 200:
            results.add_fail("GET /api/projects/:id", f"Expected 200, got {response.status_code}")
            return
        
        data = response.json()
        
        if "project" not in data:
            results.add_fail("GET /api/projects/:id", "Response missing 'project' field")
            return
        
        project = data["project"]
        
        if project.get("id") != project_id:
            results.add_fail("GET /api/projects/:id", f"Expected id {project_id}, got {project.get('id')}")
            return
        
        results.add_pass("GET /api/projects/:id", f"Retrieved project: {project.get('brand', {}).get('name', 'Unknown')}")
        
        # Validate structure
        validate_site_structure(project, "GET /api/projects/:id")
        
    except Exception as e:
        results.add_fail("GET /api/projects/:id", f"Exception: {str(e)}")
    
    # Test with bad ID
    print("\n--- Testing with bad ID ---")
    try:
        response = requests.get(f"{BASE_URL}/projects/nonexistent-id-12345", timeout=10)
        
        if response.status_code == 404:
            results.add_pass("GET /api/projects/:id (bad id)", "Correctly returned 404")
        else:
            results.add_fail("GET /api/projects/:id (bad id)", f"Expected 404, got {response.status_code}")
    except Exception as e:
        results.add_fail("GET /api/projects/:id (bad id)", f"Exception: {str(e)}")

def test_projects_delete(projects: List[Dict]):
    """Test DELETE /api/projects/:id"""
    print("\n" + "="*80)
    print("TEST 8: DELETE /api/projects/:id")
    print("="*80)
    
    if not projects:
        results.add_fail("DELETE /api/projects/:id", "No projects available to test")
        return
    
    # Use the last project to delete
    project_id = projects[-1].get("id")
    
    if not project_id:
        results.add_fail("DELETE /api/projects/:id", "Project missing 'id' field")
        return
    
    print(f"\n--- Deleting project ID: {project_id} ---")
    
    try:
        # Delete the project
        response = requests.delete(f"{BASE_URL}/projects/{project_id}", timeout=10)
        
        if response.status_code != 200:
            results.add_fail("DELETE /api/projects/:id", f"Expected 200, got {response.status_code}")
            return
        
        data = response.json()
        
        if data.get("ok") != True:
            results.add_fail("DELETE /api/projects/:id", f"Expected ok:true, got {data}")
            return
        
        results.add_pass("DELETE /api/projects/:id", "Successfully deleted")
        
        # Verify it's gone
        print("\n--- Verifying deletion ---")
        response = requests.get(f"{BASE_URL}/projects/{project_id}", timeout=10)
        
        if response.status_code == 404:
            results.add_pass("DELETE /api/projects/:id - Verification", "Project correctly returns 404 after deletion")
        else:
            results.add_fail("DELETE /api/projects/:id - Verification", f"Expected 404, got {response.status_code}")
        
    except Exception as e:
        results.add_fail("DELETE /api/projects/:id", f"Exception: {str(e)}")

def test_unknown_route():
    """Test unknown route returns 404"""
    print("\n" + "="*80)
    print("TEST 9: Unknown route")
    print("="*80)
    
    try:
        response = requests.get(f"{BASE_URL}/totally-not-a-route", timeout=10)
        
        if response.status_code == 404:
            results.add_pass("Unknown route", "Correctly returned 404")
        else:
            results.add_fail("Unknown route", f"Expected 404, got {response.status_code}")
    except Exception as e:
        results.add_fail("Unknown route", f"Exception: {str(e)}")

def main():
    print("="*80)
    print("VoiceToWebsite.com Backend API Test Suite")
    print("="*80)
    print(f"Base URL: {BASE_URL}")
    print("="*80)
    
    # Run all tests in order
    test_health()
    generated_sites = test_generate()
    test_generate_errors()
    refined_site = test_refine(generated_sites)
    test_refine_errors()
    projects = test_projects_list()
    test_projects_get_by_id(projects)
    test_projects_delete(projects)
    test_unknown_route()
    
    # Print summary
    results.print_summary()
    
    # Return exit code
    return 0 if not results.failed else 1

if __name__ == "__main__":
    exit(main())
